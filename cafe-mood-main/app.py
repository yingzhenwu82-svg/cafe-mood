from flask import Flask, jsonify, request, send_from_directory
import json
from pathlib import Path

app = Flask(__name__)

DATA_PATH = Path("data/cafes.json")

@app.route("/")
def home():
    return send_from_directory(".", "index.html")

@app.route("/css/<path:filename>")
def css_files(filename):
    return send_from_directory("css", filename)

@app.route("/js/<path:filename>")
def js_files(filename):
    return send_from_directory("js", filename)


def load_cafes():
    with DATA_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


@app.route("/api/cafes", methods=["GET"])
def get_cafes():
    cafes = load_cafes()

    area = request.args.get("area", "")
    keyword = request.args.get("keyword", "").lower()

    if area:
        cafes = [cafe for cafe in cafes if cafe["area"] == area]

    if keyword:
        cafes = [
            cafe for cafe in cafes
            if keyword in cafe["name"].lower()
            or keyword in cafe["description"].lower()
        ]

    return jsonify(cafes)


@app.route("/api/moods", methods=["GET"])
def get_moods():
    cafes = load_cafes()
    mood = request.args.get("type", "")

    results = [
        cafe for cafe in cafes
        if mood in cafe.get("moods", [])
    ]

    return jsonify(results)


if __name__ == "__main__":
    app.run(debug=True)