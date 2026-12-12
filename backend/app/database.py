
import os
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")


# Validate environment configuration
if not SUPABASE_URL:
    raise ValueError("SUPABASE_URL is missing from environment variables")

if not SUPABASE_KEY:
    raise ValueError("SUPABASE_KEY is missing from environment variables")


# Normal Supabase client
def get_client() -> Client:
    return create_client(
        SUPABASE_URL,
        SUPABASE_KEY
    )


# Elevated Supabase client
def get_service_client() -> Client:
    if not SUPABASE_SERVICE_ROLE_KEY:
        raise ValueError(
            "SUPABASE_SERVICE_ROLE_KEY is missing from environment variables"
        )

    return create_client(
        SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY
    )


# Default public client for existing code compatibility
supabase: Client = get_client()
