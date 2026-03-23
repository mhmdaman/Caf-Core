from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import mysql.connector

app = Flask(__name__)
CORS(app)

# ─── DATABASE CONNECTION ───────────────────────────────────────────────
db = mysql.connector.connect(
    host="localhost",
    user="root",
    password="sqlpassword",   # change to your MySQL password
    database="canteen"
)

cursor = db.cursor(dictionary=True)


# ─── HOME PAGE ─────────────────────────────────────────────────────────
@app.route('/')
def home():
    return render_template('index.html')


# ─── ADD FOOD ──────────────────────────────────────────────────────────
@app.route('/add_food', methods=['POST'])
def add_food():
    data         = request.json
    name         = data['food_name']
    price        = data['price']
    availability = data['availability']
    category     = data['category']

    query  = "INSERT INTO food (food_name, price, availability, category) VALUES (%s, %s, %s, %s)"
    values = (name, price, availability, category)
    cursor.execute(query, values)
    db.commit()

    return jsonify({"message": "Food added successfully"})


# ─── VIEW FOOD ─────────────────────────────────────────────────────────
@app.route('/view_food', methods=['GET'])
def view_food():
    cursor.execute("SELECT * FROM food")
    foods = cursor.fetchall()
    return jsonify(foods)


# ─── DELETE FOOD ───────────────────────────────────────────────────────
@app.route('/delete_food/<int:food_id>', methods=['DELETE'])
def delete_food(food_id):
    cursor.execute("DELETE FROM food WHERE food_id = %s", (food_id,))
    db.commit()
    return jsonify({"message": "Food deleted successfully"})


# ─── DASHBOARD ─────────────────────────────────────────────────────────
@app.route('/dashboard', methods=['GET'])
def dashboard():
    cursor.execute("SELECT COUNT(*) AS total_food FROM food")
    total_food = cursor.fetchone()['total_food']

    cursor.execute("SELECT COUNT(*) AS total_orders FROM orders")
    total_orders = cursor.fetchone()['total_orders']

    cursor.execute("SELECT IFNULL(SUM(total_price), 0) AS revenue FROM orders")
    revenue = cursor.fetchone()['revenue']

    return jsonify({
        "total_food":   total_food,
        "total_orders": total_orders,
        "revenue":      float(revenue)
    })


# ─── PLACE ORDER ───────────────────────────────────────────────────────
# Expects: { customer_name, phone, items: [{ f_name, price, quantity }], total_price }
@app.route('/place_order', methods=['POST'])
def place_order():
    data          = request.json
    items         = data['items']
    total_price   = data['total_price']
    customer_name = data.get('customer_name', 'Guest')
    phone         = data.get('phone', '')

    # Insert into orders table — now includes customer_name and phone
    cursor.execute(
        "INSERT INTO orders (customer_name, phone, total_price) VALUES (%s, %s, %s)",
        (customer_name, phone, total_price)
    )
    order_id = cursor.lastrowid

    # Insert each item into order_items table
    for item in items:
        cursor.execute(
            "INSERT INTO order_items (order_id, food_name, price, quantity) VALUES (%s, %s, %s, %s)",
            (order_id, item['f_name'], item['price'], item['quantity'])
        )

    db.commit()
    return jsonify({"message": "Order placed successfully"})


# ─── VIEW ORDERS ───────────────────────────────────────────────────────
@app.route('/view_orders', methods=['GET'])
def view_orders():
    cursor.execute("SELECT * FROM orders ORDER BY order_id DESC")
    orders = cursor.fetchall()

    for order in orders:
        cursor.execute(
            "SELECT * FROM order_items WHERE order_id = %s",
            (order['order_id'],)
        )
        order['items'] = cursor.fetchall()

    return jsonify(orders)


# ─── MAIN ──────────────────────────────────────────────────────────────
if __name__ == '__main__':
    app.run(debug=True, port=8000)