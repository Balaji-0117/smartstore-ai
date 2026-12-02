from config.llm_config import llm

response = llm.invoke(
    ""
)

print("\nGROQ response")
print(response.content)