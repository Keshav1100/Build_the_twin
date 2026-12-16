import os

from sqlalchemy import URL

SCHEMA = "customer_kyc"
PREFIX = "/customers/v1"
DEMO = os.getenv("DEMO_MODE") == "true"
URL_DB = URL.create(
    "postgresql+psycopg",
    username="postgres",
    password=os.environ["POSTGRES_PASSWORD"],
    host=os.getenv("DB_HOST", "db"),
    database="postgres",
)
