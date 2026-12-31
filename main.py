import io
import os
import uuid
from typing import Optional

import boto3
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image
from pydantic import BaseModel
from supabase import Client, create_client

# 1. Carrega as variáveis do arquivo .env
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

R2_ENDPOINT_URL = os.getenv("R2_ENDPOINT_URL")
R2_ACCESS_KEY_ID = os.getenv("R2_ACCESS_KEY_ID")
R2_SECRET_ACCESS_KEY = os.getenv("R2_SECRET_ACCESS_KEY")
R2_BUCKET_NAME = os.getenv("R2_BUCKET_NAME")
R2_PUBLIC_URL = os.getenv("R2_PUBLIC_URL", "").rstrip("/")

# 2. Conecta ao Supabase (PostgreSQL)
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# 3. Conecta ao Cloudflare R2 (usando protocolo S3 via boto3)
r2_client = boto3.client(
    "s3",
    endpoint_url=R2_ENDPOINT_URL,
    aws_access_key_id=R2_ACCESS_KEY_ID,
    aws_secret_access_key=R2_SECRET_ACCESS_KEY,
    region_name="auto",
)

# 4. Cria a aplicação FastAPI
app = FastAPI(title="AWS SBG CIMATEC - Gestão de Eventos")

# Expõe a pasta static/ (CSS, JS e imagens)
app.mount("/static", StaticFiles(directory="static"), name="static")


# ---------- Modelos de dados (Pydantic) ----------
# Definem exatamente quais campos a API aceita receber em JSON
class EventoCreate(BaseModel):
    nome: str
    descricao: Optional[str] = "Os temas do evento"
    data_inicio: str       # Ex: "2026-12-20T09:00:00"
    data_fim: str          # Ex: "2026-12-20T17:00:00"
    local: str = "A definir"
    carga_horaria: int = 8
    capacidade_maxima: int = 100
    status: str = "publicado"  # "publicado" ou "rascunho"


class InscricaoCreate(BaseModel):
    id_evento: str
    nome: str
    email: str
    instituicao: Optional[str] = "SENAI CIMATEC"


# ---------- Rotas de Página e Saúde ----------
@app.get("/")
def home():
    """Entrega o front-end principal (templates/index.html)."""
    return FileResponse("templates/index.html")


@app.get("/health")
def health_check():
    """Rota leve para checar se API e Supabase estão respondendo."""
    res = supabase.table("evt_evento").select("id_evento").limit(1).execute()
    return {"status": "ok", "supabase_conectado": res.data is not None}


# ---------- Rotas de Eventos (Supabase) ----------
@app.get("/api/eventos")
def listar_eventos():
    """Lista todos os eventos cadastrados no Supabase."""
    res = (
        supabase.table("evt_evento")
        .select("*")
        .order("data_inicio", desc=False)
        .execute()
    )
    return res.data


@app.post("/api/eventos", status_code=201)
def criar_evento(evento: EventoCreate):
    """Cria um novo evento na tabela evt_evento."""
    dados = evento.model_dump()
    res = supabase.table("evt_evento").insert(dados).execute()
    if not res.data:
        raise HTTPException(status_code=400, detail="Não foi possível criar o evento.")
    return res.data[0]

class EventoUpdate(BaseModel):
    nome: Optional[str] = None
    descricao: Optional[str] = None
    data_inicio: Optional[str] = None
    data_fim: Optional[str] = None
    local: Optional[str] = None
    carga_horaria: Optional[int] = None
    capacidade_maxima: Optional[int] = None
    status: Optional[str] = None


@app.put("/api/eventos/{id_evento}")
def atualizar_evento(id_evento: str, evento: EventoUpdate):
    """Atualiza um evento existente na tabela evt_evento."""
    dados = {k: v for k, v in evento.model_dump().items() if v is not None}
    if not dados:
        raise HTTPException(status_code=400, detail="Nenhum campo enviado para atualizar.")

    res = (
        supabase.table("evt_evento")
        .update(dados)
        .eq("id_evento", id_evento)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Evento não encontrado.")
    return res.data[0]


@app.delete("/api/eventos/{id_evento}")
def deletar_evento(id_evento: str):
    """Remove um evento da tabela evt_evento."""
    res = (
        supabase.table("evt_evento")
        .delete()
        .eq("id_evento", id_evento)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Evento não encontrado.")
    return {"ok": True, "id_evento": id_evento}


# ---------- Rota de Inscrições (usando sua função SQL) ----------
class CheckinCreate(BaseModel):
    email: str
    id_evento: Optional[str] = None  # opcional: filtra por evento se informado


# ---------- Rotas de Inscrições (Supabase) ----------
@app.get("/api/inscricoes")
def listar_inscricoes(id_evento: Optional[str] = None):
    """Lista inscrições com dados do participante, evento e presença (check-in)."""
    query = supabase.table("evt_inscricao").select(
        "id_inscricao, id_evento, data_inscricao, status_validacao, "
        "evt_participante(id_participante, nome, email, instituicao), "
        "evt_evento(nome), "
        "evt_presenca(id_presenca, data_hora_checkin, metodo)"
    )
    if id_evento:
        query = query.eq("id_evento", id_evento)

    res = query.order("data_inscricao", desc=True).execute()
    return res.data or []


@app.post("/api/inscricoes", status_code=201)
def inscrever_participante(inscricao: InscricaoCreate):
    """Chama a função SQL public.inscrever_participante no Supabase."""
    res = supabase.rpc(
        "inscrever_participante",
        {
            "p_id_evento": inscricao.id_evento,
            "p_nome": inscricao.nome.strip(),
            "p_email": inscricao.email.strip(),
            "p_instituicao": (inscricao.instituicao or "SENAI CIMATEC").strip(),
        },
    ).execute()

    resultado = res.data or {}
    if not resultado.get("sucesso"):
        raise HTTPException(
            status_code=400,
            detail=resultado.get("mensagem", "Não foi possível realizar a inscrição."),
        )
    return resultado


@app.delete("/api/inscricoes/{id_inscricao}")
def deletar_inscricao(id_inscricao: str):
    """Remove uma inscrição (e eventual presença vinculada, se houver cascade)."""
    supabase.table("evt_presenca").delete().eq("id_inscricao", id_inscricao).execute()
    res = (
        supabase.table("evt_inscricao")
        .delete()
        .eq("id_inscricao", id_inscricao)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Inscrição não encontrada.")
    return {"ok": True, "id_inscricao": id_inscricao}


# ---------- Rota de Check-in (evt_presenca) ----------
@app.post("/api/checkin")
def registrar_checkin(dados: CheckinCreate):
    """Registra presença na tabela evt_presenca a partir do e-mail do inscrito."""
    email_limpo = dados.email.strip().lower()

    # 1. Busca o participante pelo e-mail
    p_res = (
        supabase.table("evt_participante")
        .select("id_participante, nome, email")
        .eq("email", email_limpo)
        .limit(1)
        .execute()
    )
    if not p_res.data:
        raise HTTPException(
            status_code=404,
            detail="E-mail não encontrado na lista de inscritos.",
        )

    participante = p_res.data[0]

    # 2. Busca a inscrição do participante (filtrando por evento, se enviado)
    i_query = (
        supabase.table("evt_inscricao")
        .select("id_inscricao, id_evento, evt_evento(nome)")
        .eq("id_participante", participante["id_participante"])
    )
    if dados.id_evento:
        i_query = i_query.eq("id_evento", dados.id_evento)

    i_res = i_query.order("data_inscricao", desc=True).limit(1).execute()
    if not i_res.data:
        raise HTTPException(
            status_code=404,
            detail=f"{participante['nome']} não possui inscrição para este evento.",
        )

    inscricao = i_res.data[0]
    id_inscricao = inscricao["id_inscricao"]

    # 3. Verifica se já fez check-in
    ja_presente = (
        supabase.table("evt_presenca")
        .select("id_presenca, data_hora_checkin")
        .eq("id_inscricao", id_inscricao)
        .limit(1)
        .execute()
    )
    if ja_presente.data:
        return {
            "status": "ja_confirmado",
            "mensagem": f"A presença de {participante['nome']} já estava confirmada.",
            "nome": participante["nome"],
            "id_inscricao": id_inscricao,
        }

    # 4. Insere a presença em evt_presenca
    supabase.table("evt_presenca").insert(
        {
            "id_inscricao": id_inscricao,
            "metodo": "manual",
        }
    ).execute()

    return {
        "status": "confirmado",
        "mensagem": f"Presença confirmada com sucesso para {participante['nome']}!",
        "nome": participante["nome"],
        "id_inscricao": id_inscricao,
    }

# ---------- Rotas de Usuários / Perfil (evt_usuario) ----------
class UsuarioSave(BaseModel):
    nome: str
    email: str
    perfil: Optional[str] = "Administrador"
    auth_user_id: Optional[str] = None


@app.get("/api/usuarios")
def listar_usuarios():
    """Lista os usuários cadastrados na tabela evt_usuario."""
    res = supabase.table("evt_usuario").select("*").order("nome").execute()
    return res.data or []


@app.post("/api/usuarios", status_code=201)
def salvar_usuario(dados: UsuarioSave):
    """Cria ou atualiza um usuário em evt_usuario usando o e-mail como referência."""
    email_limpo = dados.email.strip().lower()
    nome_limpo = dados.nome.strip()

    if not nome_limpo or not email_limpo:
        raise HTTPException(status_code=400, detail="Nome e e-mail são obrigatórios.")

    # Verifica se já existe usuário com esse e-mail
    existente = (
        supabase.table("evt_usuario")
        .select("id_usuario")
        .eq("email", email_limpo)
        .limit(1)
        .execute()
    )

    payload = {
        "nome": nome_limpo,
        "email": email_limpo,
        "perfil": (dados.perfil or "Administrador").strip(),
    }
    if dados.auth_user_id:
        payload["auth_user_id"] = dados.auth_user_id

    if existente.data:
        id_usuario = existente.data[0]["id_usuario"]
        res = (
            supabase.table("evt_usuario")
            .update(payload)
            .eq("id_usuario", id_usuario)
            .execute()
        )
        return res.data[0]

    payload["id_usuario"] = str(uuid.uuid4())
    res = supabase.table("evt_usuario").insert(payload).execute()
    if not res.data:
        raise HTTPException(status_code=400, detail="Não foi possível salvar o usuário.")
    return res.data[0]

# ---------- Rota de Upload de Banner (Cloudflare R2 + Pillow) ----------
@app.post("/api/upload-banner")
async def upload_banner(file: UploadFile = File(...)):
    """Recebe uma imagem, comprime em WebP e salva no bucket Cloudflare R2."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Envie apenas arquivos de imagem.")

    conteudo = await file.read()

    # Comprime e redimensiona a imagem usando Pillow
    imagem = Image.open(io.BytesIO(conteudo)).convert("RGB")
    imagem.thumbnail((1600, 900))
    buffer = io.BytesIO()
    imagem.save(buffer, format="WEBP", quality=82, optimize=True)
    buffer.seek(0)

    nome_arquivo = f"banners/{uuid.uuid4().hex}.webp"

    r2_client.upload_fileobj(
        buffer,
        R2_BUCKET_NAME,
        nome_arquivo,
        ExtraArgs={"ContentType": "image/webp"},
    )

    url_publica = f"{R2_PUBLIC_URL}/{nome_arquivo}"
    return {"arquivo": nome_arquivo, "url": url_publica}