# Path Size Explorer

A local Linux disk browser with a FastAPI backend and React frontend. Browse partitions, inspect folders and files with `ls -l`-style metadata, and calculate recursive folder sizes on demand.

## Features

- Partition overview with used/available space and SSD/HDD detection
- Directory explorer with expandable nested folders
- File and folder metadata: size, permissions, owner, created and modified dates
- Human-readable sizes in B, KB, MB, GB, and TB
- Sort by name, size, created date, or modified date
- Filter by name and entry type
- Dark UI inspired by native disk tools

## Requirements

- Python 3.11+
- Node.js 20+
- Linux with access to local mount points

## Quick start

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173)

## API endpoints

- `GET /api/health`
- `GET /api/partitions`
- `GET /api/entries?path=/absolute/path&sort=name&order=asc`
- `GET /api/folder-size?path=/absolute/path`

## Security notes

- The backend binds to `127.0.0.1` by default.
- Paths are validated against discovered mount roots.
- Symbolic links that escape allowed roots are rejected.
- Folder-size walks skip symlinks to avoid cycles.

## Linux metadata caveat

Creation time is best-effort. When birth time is unavailable, the backend falls back to metadata change time (`ctime`).

## Development

```bash
# backend tests
cd backend
source .venv/bin/activate
python -m pytest tests/ -q

# frontend production build
cd frontend
npm run build
```

## Deferred ideas

- Global search across mounts
- File delete/move actions
- Multi-user authentication
- Remote host browsing

## Demo

Partition overview showing local mounts with used/available space, filesystem type, mount paths, and SSD/HDD badges:

![Path Size Explorer partition overview](docs/images/demo.png)
