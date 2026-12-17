"""QuickNotes backend: a tiny REST API. Notes are kept in memory (no database)."""
from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException

app = Flask(__name__)

notes = []    # All notes live here. They disappear when the app restarts.
next_id = 1   # ID that the next note will get.


@app.get("/api/health")
def health():
    """Used by Docker and GitHub Actions to check that the app is alive."""
    return jsonify(status="ok")


@app.get("/api/notes")
def get_notes():
    """Return all notes."""
    return jsonify(notes)


@app.post("/api/notes")
def add_note():
    """Create a note from JSON like: {"text": "Buy milk"}"""
    global next_id

    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get("text"), str):
        return jsonify(error='Send JSON like {"text": "your note"}'), 400

    text = data["text"].strip()
    if not text:
        return jsonify(error="Note cannot be empty"), 400
    if len(text) > 500:
        return jsonify(error="Note cannot be longer than 500 characters"), 400

    note = {"id": next_id, "text": text}
    notes.append(note)
    next_id += 1
    return jsonify(note), 201


@app.delete("/api/notes/<int:note_id>")
def delete_note(note_id):
    """Delete the note that has this ID."""
    for note in notes:
        if note["id"] == note_id:
            notes.remove(note)
            return jsonify(message="Note deleted")
    return jsonify(error="Note not found"), 404


@app.errorhandler(HTTPException)
def handle_http_error(e):
    """Return errors like 404 and 405 as JSON instead of HTML."""
    return jsonify(error=e.description), e.code


@app.errorhandler(Exception)
def handle_unexpected_error(e):
    """Log any unexpected crash and return a clean message."""
    app.logger.exception(e)
    return jsonify(error="Internal server error"), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
