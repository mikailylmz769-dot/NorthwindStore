# Northwind Store - Python Backend

React frontend aynen korunmuştur. ASP.NET Core backend yerine FastAPI kullanılır.

## Gereksinimler
- Python 3.10+
- PostgreSQL
- Node.js (frontend için)

## 1. PostgreSQL veritabanı
PostgreSQL'de `northwind_store` adında boş bir veritabanı oluşturun.

Örnek SQL:
```sql
CREATE DATABASE northwind_store;
```

## 2. Python backend
Proje ana klasöründe terminal açın:

Windows PowerShell:
```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

`backend/.env` dosyasındaki `DATABASE_URL` satırında PostgreSQL kullanıcı adı ve şifrenizi yazın.

Ardından:
```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 5080
```

API: http://localhost:5080
Swagger: http://localhost:5080/docs

## 3. React frontend
Yeni bir terminal açın:
```powershell
cd frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

`frontend/src/api.js` dosyası Python API adresine (`http://localhost:5080/api`) zaten ayarlıdır.

## Not
Bu eğitim/demo sürümünde kayıt ve giriş vardır; parolalar hash'lenir. Ancak ürün ve kategori API uçları kullanıcı oturumuyla korunmamaktadır. Gerçek kullanım için JWT ve yetkilendirme eklenmelidir.
