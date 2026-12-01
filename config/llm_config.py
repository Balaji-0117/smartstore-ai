import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq

# Load environment variables from .env
load_dotenv()

# Check whether API key exists
api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError(
        "GROQ_API_KEY not found. Check your .env file." 
    )

# Initialize Groq LLM
llm = ChatGroq(
    model = "openai/gpt-oss-20b",
    temperature=0.1,
    max_retries=2
)

