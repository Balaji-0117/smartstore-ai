import sqlite3
from datetime import date, timedelta
from database import get_connection

def create_tables():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.executescript("""

    CREATE TABLE IF NOT EXISTS products (

        product_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        price REAL NOT NULL CHECK(price >= 0),
        unit TEXT NOT NULL

    );

    CREATE TABLE IF NOT EXISTS suppliers (

        supplier_id TEXT PRIMARY KEY,
        supplier_name TEXT NOT NULL,
        phone TEXT

    );

    CREATE TABLE IF NOT EXISTS inventory (

        product_id TEXT PRIMARY KEY,
        on_hand INTEGER NOT NULL DEFAULT 0
            CHECK(on_hand >= 0),
        reserved INTEGER NOT NULL DEFAULT 0
            CHECK(reserved >= 0 AND reserved <= on_hand),

        FOREIGN KEY(product_id)
            REFERENCES products(product_id)

    );

    CREATE TABLE IF NOT EXISTS sales (

        sale_id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id TEXT NOT NULL,
        sale_date TEXT NOT NULL,
        quantity INTEGER NOT NULL CHECK(quantity >= 0),
        selling_price REAL NOT NULL CHECK(selling_price >= 0),

        FOREIGN KEY(product_id)
            REFERENCES products(product_id),

        UNIQUE(product_id, sale_date)

    );

    CREATE TABLE IF NOT EXISTS purchase_orders (

        order_id TEXT PRIMARY KEY,
        supplier_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        quantity_ordered INTEGER NOT NULL
            CHECK(quantity_ordered > 0),
        quantity_received INTEGER NOT NULL DEFAULT 0
            CHECK(quantity_received >= 0
                  AND quantity_received <= quantity_ordered),
        expected_delivery_date TEXT,
        status TEXT NOT NULL
            CHECK(status IN (
                'Pending',
                'Partially Received',
                'Received',
                'Cancelled'
            )),

        FOREIGN KEY(supplier_id)
            REFERENCES suppliers(supplier_id),

        FOREIGN KEY(product_id)
            REFERENCES products(product_id)

    );

    CREATE INDEX IF NOT EXISTS idx_sales_product_date
    ON sales(product_id, sale_date);

    CREATE INDEX IF NOT EXISTS idx_purchase_product_status
    ON purchase_orders(product_id, status);

""")

    conn.commit()
    conn.close()

    print("All the five tables created successfully")


def insert_sample_data():
    conn = get_connection()
    cursor = conn.cursor()

    # --------------------------------
    # 1. INSERT PRODUCTS
    # --------------------------------

    products = [

        ("P001", "Milk", "Dairy", 30, "Packet"),
        ("P002", "Bread", "Bakery", 40, "Packet"),
        ("P003", "Rice", "Grains", 65, "Kg"),
        ("P004", "Eggs", "Dairy", 7, "Piece"),
        ("P005", "Biscuits", "Snacks", 20, "Packet"),
        ("P006", "Cooking Oil", "Grocery", 150, "Litre"),
        ("P007", "Soft Drink", "Beverages", 45, "Bottle"),
        ("P008", "Shampoo", "Personal Care", 120, "Bottle"),
        ("P009", "Soap", "Personal Care", 35, "Piece"),
        ("P010", "Sugar", "Grocery", 45, "Kg")

    ]

    cursor.executemany("""

        INSERT OR IGNORE INTO products
        (product_id, name, category, price, unit)

        VALUES (?, ?, ?, ?, ?)

    """, products)


    # --------------------------------
    # 2. INSERT SUPPLIERS
    # --------------------------------

    suppliers = [

        ("S001", "Fresh Dairy Distributors", "9876543210"),
        ("S002", "City Wholesale Traders", "9876543211"),
        ("S003", "Daily Needs Suppliers", "9876543212"),
        ("S004", "Beverage Hub", "9876543213"),
        ("S005", "Personal Care Distributors", "9876543214")

    ]

    cursor.executemany("""

        INSERT OR IGNORE INTO suppliers
        (supplier_id, supplier_name, phone)

        VALUES (?, ?, ?)

    """, suppliers)


    # --------------------------------
    # 3. INSERT INVENTORY
    # --------------------------------

    inventory = [

        ("P001", 100, 10),
        ("P002", 25, 5),
        ("P003", 200, 20),
        ("P004", 60, 10),
        ("P005", 150, 15),
        ("P006", 40, 5),
        ("P007", 30, 5),
        ("P008", 80, 10),
        ("P009", 120, 20),
        ("P010", 90, 10)

    ]

    cursor.executemany("""

        INSERT OR IGNORE INTO inventory
        (product_id, on_hand, reserved)

        VALUES (?, ?, ?)

    """, inventory)


    # --------------------------------
    # 4. INSERT SALES HISTORY
    # --------------------------------

    # Average daily sales for each product

    base_sales = {
        "P001": 35,
        "P002": 20,
        "P003": 12,
        "P004": 45,
        "P005": 25,
        "P006": 8,
        "P007": 30,
        "P008": 5,
        "P009": 12,
        "P010": 10
    }

    product_prices = {
        product[0]: product[3]
        for product in products
    }

    sales_records = []

    today = date.today()

    # Generate 30 days of sales history
    for day in range(30):

        current_date = today - timedelta(days=day)

        for product_id, base_quantity in base_sales.items():

            # Deterministic variation to simulate daily changes
            variation = ((day * 7 + int(product_id[1:])) % 9) - 4

            quantity = max(0, base_quantity + variation)

            # Slightly higher weekend sales
            if current_date.weekday() >= 5:
                quantity += 3

            sales_records.append((
                product_id,
                current_date.isoformat(),
                quantity,
                product_prices[product_id]
            ))


    cursor.executemany("""

        INSERT OR IGNORE INTO sales
        (product_id, sale_date, quantity, selling_price)

        VALUES (?, ?, ?, ?)

    """, sales_records)


    # --------------------------------
    # 5. INSERT PURCHASE ORDERS
    # --------------------------------

    purchase_orders = [

        (
            "PO001", "S001", "P001",
            200, 0,
            (today + timedelta(days=2)).isoformat(),
            "Pending"
        ),

        (
            "PO002", "S002", "P003",
            100, 50,
            (today + timedelta(days=1)).isoformat(),
            "Partially Received"
        ),

        (
            "PO003", "S004", "P007",
            100, 0,
            (today + timedelta(days=3)).isoformat(),
            "Pending"
        )

    ]

    cursor.executemany("""

        INSERT OR IGNORE INTO purchase_orders
        (
            order_id,
            supplier_id,
            product_id,
            quantity_ordered,
            quantity_received,
            expected_delivery_date,
            status
        )

        VALUES (?, ?, ?, ?, ?, ?, ?)

    """, purchase_orders)


    conn.commit()
    conn.close()

    print("Sample supermarket data inserted successfully!")


if __name__ == "__main__":

    create_tables()
    insert_sample_data()

    print("SmartStore AI database initialization completed!")