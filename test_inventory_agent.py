from agents.inventory_agent import ask_inventory_agent

print("\n===================================")
print(" SMARTSTORE AI - INVENTORY AGENT")
print("===================================")

while True:

    question = input("\nOwner: ")

    if question.lower() in ["exit", "quit", "stop"]:
        print("Inventory Agent: GoodBye!..")
        break

    try:
        response = ask_inventory_agent(question)
        print("\nInventory Agent:")
        print(response)
    except Exception as e:
        print("\nError:", e)