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
@app.post("/api/inscricoes")
def inscrever_participante(inscricao: InscricaoCreate):
    """Chama a função SQL public.inscrever_participante no Supabase."""
    # IMPORTANTE: os nomes das chaves abaixo devem bater com os nomes dos
    # parâmetros definidos na sua função SQL inscrever_participante no Supabase.
    res = supabase.rpc(
        "inscrever_participante",
        {
            "p_id_evento": inscricao.id_evento,
            "p_nome": inscricao.nome,
            "p_email": inscricao.email,
            "p_instituicao": inscricao.instituicao,
        },
    ).execute()
    return res.data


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
