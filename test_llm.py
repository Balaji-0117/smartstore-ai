from config.llm_config import llm

response = llm.invoke(
    "Hey buddy until when you are trained"
)

print("\nGROQ response")
print(response.content)