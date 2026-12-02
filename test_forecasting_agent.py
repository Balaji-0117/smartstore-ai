
from agents.forecasting_agent import ask_forecasting_agent


print("\n===================================")
print(" SMARTSTORE AI - FORECASTING AGENT")
print("===================================")

while True:

    question = input("\nOwner: ")

    if question.lower() in ["exit", "quit", "stop"]:
        print("Forecasting Agent: Goodbye!")
        break

    try:
        response = ask_forecasting_agent(question)

        print("\nForecasting Agent:")
        print(response)

    except Exception as e:
        print("\nError:", e)
