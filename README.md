# ☕ CaféCore — Canteen Management System

CaféCore is a web-based Canteen Management System built with Python Flask and vanilla JavaScript that automates food ordering, billing, and record management for a college canteen.

## Tech Stack
- **Backend:** Python, Flask
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Database:** MySQL
- **Fonts:** Google Fonts (Playfair Display, DM Sans)

## Features
- Menu management (add, enable/disable, delete items)
- Customer registration
- Cart-based order placement
- Payment tracking (Cash, UPI, Card)
- Order history and sales reports

## Setup

```bash
git clone https://github.com/your-username/cafecore.git
cd cafecore

pip install flask mysql-connector-python

python server.py
```

Then open `http://localhost:8000` in your browser.

## Project Structure
```
cafecore/
├── server.py
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── app.js
```
