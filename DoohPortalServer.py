from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import os
import re

app = Flask(__name__)
CORS(app)

# Base Path (Integrated structure)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Internal paths (All tools moved inside DoohPortal)
VOTE_DIR = os.path.join(BASE_DIR, 'Vote')
VOTE_FILE = os.path.join(VOTE_DIR, 'votes.json')
# Master Student List (Centralized in DoohPortal)
STUDENT_FILE = os.path.join(BASE_DIR, 'Student.md')

# Reset votes.json on STARTUP
if os.path.exists(VOTE_FILE):
    print("Initializing fresh session (Clearing old votes)...")
    with open(VOTE_FILE, 'w', encoding='utf-8') as f:
        json.dump([], f)

def get_students():
    if not os.path.exists(STUDENT_FILE):
        print(f"Error: {STUDENT_FILE} not found")
        return []
    students = []
    with open(STUDENT_FILE, 'r', encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            name = re.sub(r'^[-*•\d+\.]\s*', '', line).strip()
            if name:
                students.append(name)
    return students

# --- Portal Routes ---
@app.route('/')
def portal_index():
    return send_from_directory(BASE_DIR, 'index.html')

# --- Tool Static Serving (Relative to BASE_DIR now)
@app.route('/Lot/<path:path>')
def serve_lot(path):
    return send_from_directory(os.path.join(BASE_DIR, 'Lot'), path)

@app.route('/Lot/')
def serve_lot_index():
    return send_from_directory(os.path.join(BASE_DIR, 'Lot'), 'index.html')

@app.route('/Random/<path:path>')
def serve_random(path):
    return send_from_directory(os.path.join(BASE_DIR, 'Random'), path)

@app.route('/Random/')
def serve_random_index():
    return send_from_directory(os.path.join(BASE_DIR, 'Random'), 'index.html')

@app.route('/Vote/<path:path>')
def serve_vote(path):
    return send_from_directory(VOTE_DIR, path)

@app.route('/Vote/')
def serve_vote_index():
    return send_from_directory(VOTE_DIR, 'index.html')

@app.route('/TeamMatching/<path:path>')
def serve_teammatching(path):
    return send_from_directory(os.path.join(BASE_DIR, 'TeamMatching'), path)

@app.route('/TeamMatching/')
def serve_teammatching_index():
    return send_from_directory(os.path.join(BASE_DIR, 'TeamMatching'), 'index.html')

# --- Vote API Integration ---
@app.route('/api/students', methods=['GET'])
def api_students():
    return jsonify(get_students())

@app.route('/api/save_students', methods=['POST'])
def api_save_students():
    data = request.json
    names = data.get('names', [])
    if not isinstance(names, list):
        return jsonify({"error": "Invalid data format"}), 400
    
    try:
        with open(STUDENT_FILE, 'w', encoding='utf-8') as f:
            f.write("# Student List\n") # Optional header
            for name in names:
                f.write(f"{name}\n")
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/vote', methods=['POST'])
def api_vote():
    data = request.json
    voter = data.get('voter', '').strip()
    if not data or 'scores' not in data or not voter:
        return jsonify({"error": "Invalid data"}), 400
    try:
        with open(VOTE_FILE, 'r+', encoding='utf-8') as f:
            votes = json.load(f)
            if any(v.get('voter') == voter for v in votes):
                return jsonify({"error": "이미 투표에 참여하셨습니다!"}), 403
            votes.append(data)
            f.seek(0)
            json.dump(votes, f, ensure_ascii=False, indent=4)
            f.truncate()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/results', methods=['GET'])
def api_results():
    try:
        # Ensure file exists
        if not os.path.exists(VOTE_FILE):
            with open(VOTE_FILE, 'w', encoding='utf-8') as f:
                json.dump([], f)
            return jsonify({"results": [], "voters": []})

        with open(VOTE_FILE, 'r', encoding='utf-8') as f:
            votes = json.load(f)
        students = get_students()
        results = {name: {"total": 0, "count": 0} for name in students}
        for vote in votes:
            for name, score in vote.get('scores', {}).items():
                if name in results:
                    results[name]["total"] += int(score)
                    results[name]["count"] += 1
        final_data = []
        for name, data in results.items():
            avg = round(data["total"] / data["count"], 2) if data["count"] > 0 else 0
            final_data.append({"name": name, "average": avg, "total": data["total"], "count": data["count"]})
        final_data.sort(key=lambda x: x['average'], reverse=True)
        voters = [v.get('voter') for v in votes if v.get('voter')]
        return jsonify({"results": final_data, "voters": voters})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/reset_votes', methods=['POST'])
def api_reset_votes():
    try:
        with open(VOTE_FILE, 'w', encoding='utf-8') as f:
            json.dump([], f)
        return jsonify({"success": True, "message": "투표 기록이 초기화되었습니다."})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# CSS/JS relative paths fix in DoohPortal
@app.route('/<path:path>')
def serve_root_files(path):
    return send_from_directory(BASE_DIR, path)

if __name__ == '__main__':
    print("Dooh Portal Master Server is starting...")
    # Using Port 8080 for consistency or keep 5000? Let's use 5000 as default for Portal.
    print("Access at: http://0.0.0.0:5000")
    app.run(host='0.0.0.0', port=5000, debug=False)
