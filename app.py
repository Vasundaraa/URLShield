
import re
import sqlite3
import ipaddress

from datetime import datetime
from urllib.parse import urlparse
from flask import Flask, request, jsonify, render_template

app = Flask(__name__)

DATABASE = "history.db"


# =====================================
# 1. DATABASE INITIALIZATION
# =====================================

def init_db():

    conn = sqlite3.connect(DATABASE)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS scans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url TEXT NOT NULL,
            score INTEGER NOT NULL,
            verdict TEXT NOT NULL,
            scanned_at TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


# =====================================
# 2. URL ANALYSIS ENGINE
# =====================================

def analyze_url(raw_url):

    url = raw_url.strip()

    # Basic validation

    if not url or len(url) > 2048:
        raise ValueError("Enter a valid URL.")

    if re.search(r"\s", url):
        raise ValueError("URL must not contain spaces.")

    # Check original HTTPS usage

    has_https = url.lower().startswith("https://")

    # Add scheme if missing

    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url):
        url = "https://" + url

    parsed = urlparse(url)

    if parsed.scheme not in ["http", "https"]:
        raise ValueError("Only HTTP and HTTPS URLs are supported.")

    try:
        hostname = parsed.hostname
        parsed.port
    except ValueError:
        raise ValueError("Invalid URL or port number.")

    if not hostname:
        raise ValueError("Invalid domain name.")

    if len(hostname) > 253:
        raise ValueError("Domain name is too long.")

    # Reject malformed domain labels

    try:
        ipaddress.ip_address(hostname)
        is_ip = True

    except ValueError:
        is_ip = False

        if not re.fullmatch(
            r"(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)(?:\.(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?))*\.?",
            hostname
        ):
            raise ValueError("Invalid domain format.")

    score = 0
    indicators = []

    # Function to add risk points

    def add_risk(label, detail, points):

        nonlocal score

        score += points

        indicators.append({
            "label": label,
            "detail": detail,
            "points": points
        })


    # CHECK 1: HTTPS

    if not has_https:

        add_risk(
            "HTTPS not detected",
            "The submitted URL does not explicitly use HTTPS.",
            15
        )


    # CHECK 2: IP ADDRESS

    if is_ip:

        add_risk(
            "IP address detected",
            "The website uses an IP address instead of a domain name.",
            25
        )


    # CHECK 3: @ SYMBOL

    if "@" in parsed.netloc:

        add_risk(
            "Suspicious @ symbol",
            "The URL contains an @ symbol in its network location.",
            20
        )


    # CHECK 4: URL LENGTH

    if len(url) > 75:

        add_risk(
            "Unusually long URL",
            "Long URLs can hide suspicious destinations.",
            10
        )


    # CHECK 5: MULTIPLE HYPHENS

    if hostname.count("-") >= 2:

        add_risk(
            "Multiple hyphens",
            "The domain contains multiple hyphens.",
            10
        )


    # CHECK 6: SUBDOMAINS

    domain_parts = hostname.split(".")

    if not is_ip and len(domain_parts) > 3:

        add_risk(
            "Multiple subdomains",
            "The domain contains several subdomain levels.",
            10
        )


    # CHECK 7: SUSPICIOUS KEYWORDS

    keywords = [
        "login",
        "verify",
        "account",
        "update",
        "password",
        "banking",
        "confirm",
        "secure",
        "signin",
        "wallet"
    ]

    found_keywords = [
        word for word in keywords
        if word in url.lower()
    ]

    if found_keywords:

        add_risk(
            "Suspicious keywords",
            "Found: " + ", ".join(found_keywords),
            15
        )


    # CHECK 8: URL SHORTENERS

    shorteners = [
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "is.gd",
        "cutt.ly",
        "shorturl.at"
    ]

    if hostname.lower().rstrip(".") in shorteners:

        add_risk(
            "URL shortener detected",
            "The destination is hidden behind a shortened URL.",
            20
        )


    # CHECK 9: PUNYCODE

    if "xn--" in hostname.lower():

        add_risk(
            "Punycode domain detected",
            "The domain uses encoded international characters.",
            20
        )


    # CHECK 10: UNUSUAL DOMAIN EXTENSION

    suspicious_tlds = [
        "zip",
        "mov",
        "click",
        "top",
        "work",
        "country"
    ]

    tld = hostname.lower().rstrip(".").split(".")[-1]

    if tld in suspicious_tlds:

        add_risk(
            "Unusual domain extension",
            "The domain extension deserves additional checking.",
            10
        )


    # FINAL SCORE

    score = min(score, 100)

    if score >= 60:

        verdict = "HIGH RISK"

    elif score >= 30:

        verdict = "SUSPICIOUS"
    elif score==0:
        verdict="SAFE"

    else:

        verdict = "LOW RISK"


    # No warnings found

    if not indicators:

        indicators.append({
            "label": "No listed warning signs",
            "detail": "The URL did not trigger our current detection rules.",
            "points": 0
        })


    return {
        "url": url,
        "domain": hostname,
        "score": score,
        "verdict": verdict,
        "indicators": indicators,
        "indicator_count": sum(
            1 for item in indicators
            if item["points"] > 0
        )
    }


# =====================================
# 3. SAVE SCAN HISTORY
# =====================================

def save_scan(url, score, verdict):

    conn = sqlite3.connect(DATABASE)

    conn.execute("""
        INSERT INTO scans
        (url, score, verdict, scanned_at)
        VALUES (?, ?, ?, ?)
    """, (
        url,
        score,
        verdict,
        datetime.now().strftime("%d-%m-%Y %I:%M %p")
    ))

    conn.commit()
    conn.close()


# =====================================
# 4. HOME PAGE
# =====================================

@app.route("/")
def home():

    return render_template("index.html")


# =====================================
# 5. SCAN URL API
# =====================================

@app.route("/api/scan", methods=["POST"])
def scan():

    data = request.get_json(silent=True) or {}

    url = data.get("url", "")

    if not isinstance(url, str):

        return jsonify({
            "error": "Invalid URL input."
        }), 400

    try:

        result = analyze_url(url)

        save_scan(
            result["url"],
            result["score"],
            result["verdict"]
        )

        return jsonify(result)

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400


# =====================================
# 6. GET SCAN HISTORY
# =====================================

@app.route("/api/history", methods=["GET"])
def history():

    conn = sqlite3.connect(DATABASE)

    conn.row_factory = sqlite3.Row

    rows = conn.execute("""
        SELECT * FROM scans
        ORDER BY id DESC
        LIMIT 20
    """).fetchall()

    conn.close()

    return jsonify([
        dict(row) for row in rows
    ])


# =====================================
# 7. CLEAR SCAN HISTORY
# =====================================

@app.route("/api/history", methods=["DELETE"])
def delete_history():

    conn = sqlite3.connect(DATABASE)

    conn.execute("DELETE FROM scans")

    conn.commit()
    conn.close()

    return jsonify({
        "message": "History cleared successfully."
    })


# =====================================
# 8. START FLASK SERVER
# =====================================

init_db()

if __name__ == "__main__":

    app.run(debug=True)
