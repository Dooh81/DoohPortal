from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import os
import re

app = Flask(__name__)
CORS(app) # Enable CORS for all routes

VOTE_FILE = 'votes.json'
STUDENT_FILE = os.path.join('..', 'Vote', 'Student.md')

# Reset votes.json on STARTUP to clear previous session data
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
            # Remove list markers but preserve the name exactly
            # Handle cases like "1. Name", "- Name", etc.
            name = re.sub(r'^[-*•\d+\.]\s*', '', line).strip()
            if name:
                students.append(name)
    print(f"Loaded {len(students)} students from {STUDENT_FILE}")
    return students

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/api/students', methods=['GET'])
def api_students():
    return jsonify(get_students())

@app.route('/api/vote', methods=['POST'])
def api_vote():
    # ... existing vote logic ...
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
    # ... existing results logic ...
    try:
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
        
        return jsonify({
            "results": final_data,
            "voters": voters
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/<path:path>')
def static_files(path):
    return send_from_directory('.', path)

if __name__ == '__main__':
    # Listen on all interfaces so classmates can connect via IP
    print("Vote Server is starting on port 5000...")
    print("Connect via: http://<YOUR_IP>:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
