import os
import psycopg2
from psycopg2 import pool
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Any
import logging

# Configure Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="LetzRyd Fleet Safety API - Accidents Portal")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────────────────
# Connection Pool
# ─────────────────────────────────────────────────────────
try:
    postgreSQL_pool = psycopg2.pool.SimpleConnectionPool(
        1, 20,
        user=os.environ.get("DB_USER", "postgres"),
        password=os.environ.get("DB_PASS", r"8S5]U3@L^Xz)\FH}"),
        host=os.environ.get("DB_HOST", "35.200.196.113"),
        port=os.environ.get("DB_PORT", "5432"),
        database=os.environ.get("DB_NAME", "postgres")
    )
    if postgreSQL_pool:
        print("[OK] Connection pool created successfully")
except (Exception, psycopg2.DatabaseError) as error:
    print("[ERROR] Error connecting to PostgreSQL:", error)

# ─────────────────────────────────────────────────────────
# Startup — Tables + Seed Data
# ─────────────────────────────────────────────────────────
@app.on_event("startup")
def startup_event():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        
        # ── cities ──────────────────────────────────────
        cur.execute("CREATE TABLE IF NOT EXISTS cities (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL UNIQUE);")
        cur.execute("SELECT COUNT(*) FROM cities;")
        if cur.fetchone()[0] == 0:
            cur.execute("INSERT INTO cities (name) VALUES ('Hyderabad'), ('Bangalore'), ('Mumbai'), ('Chennai'), ('Delhi') ON CONFLICT (name) DO NOTHING;")
            print("[OK] Cities seeded")

        # ── accidents_registry ───────────────────────────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS accidents_registry (
                id SERIAL PRIMARY KEY,
                
                -- Panel 1: Incident & Vehicle Details
                vehicle_number VARCHAR(100),
                vendor_id VARCHAR(100),
                vendor_name VARCHAR(255),
                city_name VARCHAR(100),
                date_of_accident VARCHAR(50),
                time_of_accident VARCHAR(50),
                place_of_accident TEXT,
                vehicle_status VARCHAR(100),
                
                -- Panel 2: Driver & Passenger Information
                driver_id VARCHAR(100),
                driver_name VARCHAR(255),
                no_of_persons VARCHAR(50),
                third_party_involvement VARCHAR(50),
                fir_filed VARCHAR(50),
                
                -- Panel 3: Inspection & Financial Impact
                accident_reason TEXT,
                accident_inspection TEXT,
                insurance_status VARCHAR(100),
                repair_cost VARCHAR(50),
                toeing_cost VARCHAR(50),
                challan_amount VARCHAR(50),
                fine_amount VARCHAR(50),
                comments TEXT,
                
                -- Panel 4: Photographic Evidence
                front_vehicle_photo TEXT,
                back_vehicle_photo TEXT,
                right_vehicle_photo TEXT,
                left_vehicle_photo TEXT,
                fir_document_copy TEXT,
                
                is_migrated BOOLEAN NULL,
                created_at TIMESTAMP DEFAULT NOW()
            );
        """)
        conn.commit()
        cur.close()
        print("[OK] Database setup complete - accidents_registry table ready")
    except Exception as e:
        print(f"[ERROR] Startup error: {e}")
        conn.rollback()
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Models
# ─────────────────────────────────────────────────────────
class AccidentData(BaseModel):
    # Panel 1
    vehicle_number: str
    vendor_id: Optional[str] = None
    vendor_name: str
    city_name: str
    date_of_accident: str
    time_of_accident: str
    place_of_accident: str
    vehicle_status: str
    
    # Panel 2
    driver_id: str
    driver_name: str
    no_of_persons: str
    third_party_involvement: str
    fir_filed: str
    
    # Panel 3
    accident_reason: str
    accident_inspection: str
    insurance_status: str
    repair_cost: Optional[str] = None
    toeing_cost: Optional[str] = None
    challan_amount: Optional[str] = None
    fine_amount: Optional[str] = None
    comments: Optional[str] = None
    
    # Panel 4
    front_vehicle_photo: Optional[Any] = None
    back_vehicle_photo: Optional[Any] = None
    right_vehicle_photo: Optional[Any] = None
    left_vehicle_photo: Optional[Any] = None
    fir_document_copy: Optional[Any] = None

def extract_image(val: Any) -> Optional[str]:
    if val is None: return None
    if isinstance(val, list) and len(val) > 0:
        first = val[0]
        return first.get("content") if isinstance(first, dict) else str(first)
    return val if isinstance(val, str) and val.startswith("data:") else None

# ─────────────────────────────────────────────────────────
# Cities API
# ─────────────────────────────────────────────────────────
@app.get("/api/cities")
def get_all_cities():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT id, name FROM cities ORDER BY id;")
        return [{"value": r[1], "text": r[1]} for r in cur.fetchall()]
    except Exception as e:
        logger.error(f"Error fetching cities: {e}")
        return [] 
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Accidents API: List (For the Registry Dashboard)
# ─────────────────────────────────────────────────────────
@app.get("/api/accident")
def get_all_accidents():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        # Exclude heavy base64 strings from list fetch to keep dashboard fast
        cur.execute("""
            SELECT id, vehicle_number, vendor_name, city_name, date_of_accident, 
                   time_of_accident, driver_name, vehicle_status, repair_cost, created_at 
            FROM accidents_registry ORDER BY id DESC;
        """)
        cols = [d[0] for d in cur.description]
        result = [dict(zip(cols, row)) for row in cur.fetchall()]
        return result
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Accidents API: Single Fetch (For Editing Form)
# ─────────────────────────────────────────────────────────
@app.get("/api/accident/{id}")
def get_accident(id: int):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM accidents_registry WHERE id = %s;", (id,))
        r = cur.fetchone()
        if not r: raise HTTPException(status_code=404, detail="Record not found")
        cols = [d[0] for d in cur.description]
        return dict(zip(cols, r))
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Accidents API: Create
# ─────────────────────────────────────────────────────────
@app.post("/api/accident")
def create_accident(data: AccidentData):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO accidents_registry (
                vehicle_number, vendor_id, vendor_name, city_name, date_of_accident, time_of_accident, place_of_accident, vehicle_status,
                driver_id, driver_name, no_of_persons, third_party_involvement, fir_filed,
                accident_reason, accident_inspection, insurance_status, repair_cost, toeing_cost, challan_amount, fine_amount, comments,
                front_vehicle_photo, back_vehicle_photo, right_vehicle_photo, left_vehicle_photo, fir_document_copy
            ) VALUES (
                %s,%s,%s,%s,%s,%s,%s,%s,
                %s,%s,%s,%s,%s,
                %s,%s,%s,%s,%s,%s,%s,%s,
                %s,%s,%s,%s,%s
            ) RETURNING id;
        """, (
            data.vehicle_number, data.vendor_id, data.vendor_name, data.city_name, data.date_of_accident, data.time_of_accident, data.place_of_accident, data.vehicle_status,
            data.driver_id, data.driver_name, data.no_of_persons, data.third_party_involvement, data.fir_filed,
            data.accident_reason, data.accident_inspection, data.insurance_status, data.repair_cost, data.toeing_cost, data.challan_amount, data.fine_amount, data.comments,
            extract_image(data.front_vehicle_photo), extract_image(data.back_vehicle_photo), extract_image(data.right_vehicle_photo), extract_image(data.left_vehicle_photo), extract_image(data.fir_document_copy)
        ))
        new_id = cur.fetchone()[0]
        conn.commit()
        return {"success": True, "id": new_id}
    except Exception as e:
        logger.error(f"DB Insert Error: {e}")
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Accidents API: Update (PUT)
# ─────────────────────────────────────────────────────────
@app.put("/api/accident/{id}")
def update_accident(id: int, data: AccidentData):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("""
            UPDATE accidents_registry SET 
                vehicle_number=%s, vendor_id=%s, vendor_name=%s, city_name=%s, date_of_accident=%s, time_of_accident=%s, place_of_accident=%s, vehicle_status=%s,
                driver_id=%s, driver_name=%s, no_of_persons=%s, third_party_involvement=%s, fir_filed=%s,
                accident_reason=%s, accident_inspection=%s, insurance_status=%s, repair_cost=%s, toeing_cost=%s, challan_amount=%s, fine_amount=%s, comments=%s,
                front_vehicle_photo=%s, back_vehicle_photo=%s, right_vehicle_photo=%s, left_vehicle_photo=%s, fir_document_copy=%s
            WHERE id = %s;
        """, (
            data.vehicle_number, data.vendor_id, data.vendor_name, data.city_name, data.date_of_accident, data.time_of_accident, data.place_of_accident, data.vehicle_status,
            data.driver_id, data.driver_name, data.no_of_persons, data.third_party_involvement, data.fir_filed,
            data.accident_reason, data.accident_inspection, data.insurance_status, data.repair_cost, data.toeing_cost, data.challan_amount, data.fine_amount, data.comments,
            extract_image(data.front_vehicle_photo), extract_image(data.back_vehicle_photo), extract_image(data.right_vehicle_photo), extract_image(data.left_vehicle_photo), extract_image(data.fir_document_copy),
            id
        ))
        conn.commit()
        return {"success": True}
    except Exception as e:
        logger.error(f"DB Update Error: {e}")
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Static files
# ─────────────────────────────────────────────────────────
app.mount("/", StaticFiles(directory=".", html=True), name="static")