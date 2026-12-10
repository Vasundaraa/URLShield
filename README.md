# 🛡️ PhishGuard – Phishing URL Detector

PhishGuard is a web-based phishing URL detection system built using Python Flask. It analyzes submitted URLs using rule-based security checks and assigns a risk score to help identify potentially suspicious websites.

## ✨ Features

- **URL Scanning:** Analyze website URLs for suspicious characteristics.
- **Risk Score:** Calculate a risk score based on detected indicators.
- **Risk Classification:** Categorize URLs as Low Risk, Suspicious, or High Risk.
- **Security Indicators:** Display the suspicious characteristics identified during analysis.
- **Scan History:** Store and view previous URL scan results.
- **Dashboard Statistics:** Display total scans and risk-level statistics.
- **Clear History:** Remove previously stored scan records.
- **Interactive Dashboard:** Use a responsive interface with animated scanning feedback.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | Web framework |
| HTML5 | Page structure |
| CSS3 | Dashboard styling |
| JavaScript | Frontend interactions |
| SQLite | Scan history storage |
| Git & GitHub | Version control |

## 📂 Project Structure

```text
PhishGuard/
│
├── app.py
├── requirements.txt
├── .gitignore
│
├── templates/
│   └── index.html
│
├── static/
│   ├── style.css
│   └── app.js
│
└── history.db  (generated locally)
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Vasundaraa/PhishGuard.git
```

### 2. Navigate to the project directory

```bash
cd PhishGuard
```

### 3. Create a virtual environment

```bash
python -m venv venv
```

### 4. Activate the virtual environment

**Windows:**

```bash
venv\Scripts\activate
```

### 5. Install dependencies

```bash
pip install -r requirements.txt
```

### 6. Run the application

```bash
python app.py
```

### 7. Open the application

Visit the following address in your browser:

```text
http://127.0.0.1:5000/
```

## 🔍 How It Works

1. Enter a website URL into the scanner.
2. PhishGuard validates and analyzes the submitted URL.
3. Rule-based checks identify potentially suspicious characteristics.
4. A risk score is calculated using the detected indicators.
5. The application classifies the URL into a risk category.
6. The scan result is stored in the local SQLite database.

## ⚠️ Disclaimer

PhishGuard uses heuristic, rule-based URL analysis. It does not provide a guarantee that a website is safe or malicious, and it does not replace professional threat-intelligence services.

A Low Risk result does not guarantee that a website is safe. Always exercise caution when visiting unfamiliar websites.

## 👩‍💻 Developer

**Vasundaraa Devi**

GitHub: [@Vasundaraa](https://github.com/Vasundaraa)

---

⭐ If you find this project interesting, consider giving the repository a star!
