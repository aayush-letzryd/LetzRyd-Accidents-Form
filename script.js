/* ═══════════════════════════════════════════════════════════
   LetzRyd Partner Accidents Portal — script.js
   Full Production Framework: SurveyJS + Dual-Tab Registry + API
   Uncompromised Standard for LetzRyd Fleet Safety Operations
═══════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────────────────
// SurveyJS Form Definition (Strict Mapping to Accident Schema)
// ─────────────────────────────────────────────────────────
const surveyJson = {
    showQuestionNumbers: "off",
    widthMode: "responsive",
    checkErrorsMode: "onValueChanged",

    completedHtml: `
        <div style="text-align:center;padding:48px 24px;">
            <svg style="width:64px;height:64px;color:#1ab394;margin:0 auto 20px;display:block;" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke-linecap="round" stroke-linejoin="round"/>
                <polyline points="22 4 12 14.01 9 11.01" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <h2 style="font-size:22px;font-weight:700;color:#0a1650;margin-bottom:8px;font-family:'Poppins',sans-serif;">Accident Reported Successfully</h2>
            <p style="color:#64748b;font-size:14px;margin-bottom:28px;font-family:'DM Sans',sans-serif;">The incident report, financial liabilities, and photographic evidence have been securely logged.</p>
            <div style="display:flex; justify-content:center; gap: 12px;">
                <button onclick="showTab('registry')" style="background:#f3f4f6;color:#374151;border:1px solid #d1d5db;border-radius:8px;padding:10px 24px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit;">
                    View Registry
                </button>
                <button onclick="startNewAccident()" style="background:#1ab394;color:#fff;border:none;border-radius:8px;padding:10px 24px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit;box-shadow:0 4px 6px rgba(26,179,148,0.2);">
                    + Log New Incident
                </button>
            </div>
        </div>
    `,

    elements: [
        // ---------------------------------------------------------
        // PANEL 1: INCIDENT & VEHICLE DETAILS
        // ---------------------------------------------------------
        {
            type: "panel",
            name: "incident_details_panel",
            title: "1. INCIDENT & VEHICLE DETAILS",
            description: "Core information regarding the vehicle, vendor, and accident context.",
            width: "48%",
            elements: [
                { type: "text", name: "vehicle_number", title: "🔢 VEHICLE NUMBER", placeholder: "e.g., TS09 EA 1111...", isRequired: true, maxLength: 20 },
                { type: "text", name: "vendor_id", title: "🆔 VENDOR ID", placeholder: "Enter vendor ID..." },
                { type: "text", name: "vendor_name", title: "🏢 VENDOR NAME", placeholder: "Official vendor name...", isRequired: true },
                { type: "dropdown", name: "city_name", title: "🏙️ CITY", placeholder: "Select city...", isRequired: true, choicesByUrl: { url: "/api/cities", valueName: "value", titleName: "text" } },
                { type: "text", name: "date_of_accident", title: "📅 DATE OF ACCIDENT", inputType: "date", isRequired: true },
                { type: "text", name: "time_of_accident", title: "⏰ TIME OF ACCIDENT", inputType: "time", isRequired: true },
                { type: "text", name: "place_of_accident", title: "📍 PLACE OF ACCIDENT", placeholder: "Specific location/landmark...", isRequired: true },
                { type: "radiogroup", name: "vehicle_status", title: "🚦 CURRENT VEHICLE STATUS", choices: ["Drivable", "Needs Towing", "Impounded by Police"], colCount: 3, isRequired: true }
            ]
        },
        // ---------------------------------------------------------
        // PANEL 2: DRIVER & PASSENGER INFORMATION
        // ---------------------------------------------------------
        {
            type: "panel",
            name: "driver_info_panel",
            title: "2. DRIVER & PASSENGER INFORMATION",
            description: "Details regarding the assigned driver and external involvement.",
            width: "48%",
            startWithNewLine: false,
            elements: [
                { type: "text", name: "driver_id", title: "🪪 DRIVER ID", placeholder: "Enter driver ID...", isRequired: true },
                { type: "text", name: "driver_name", title: "👤 DRIVER NAME", placeholder: "Full legal name...", isRequired: true },
                { type: "text", name: "no_of_persons", title: "👥 NO. OF PERSONS IN VEHICLE", inputType: "number", isRequired: true, min: 0 },
                { type: "radiogroup", name: "third_party_involvement", title: "⚠️ THIRD-PARTY INVOLVEMENT?", choices: ["Yes", "No"], colCount: 2, isRequired: true },
                { type: "radiogroup", name: "fir_filed", title: "🚓 POLICE FIR FILED?", choices: ["Yes", "No"], colCount: 2, isRequired: true }
            ]
        },
        // ---------------------------------------------------------
        // PANEL 3: INSPECTION & FINANCIAL IMPACT
        // ---------------------------------------------------------
        {
            type: "panel",
            name: "inspection_financial_panel",
            title: "3. INSPECTION & FINANCIAL IMPACT",
            description: "Record of damages, insurance status, and associated penalty costs.",
            width: "48%",
            elements: [
                { type: "text", name: "accident_reason", title: "❓ ACCIDENT REASON", placeholder: "Brief cause (e.g., Rear-ended, Skidded)...", isRequired: true },
                { type: "comment", name: "accident_inspection", title: "📋 ACCIDENT INSPECTION (DAMAGE SUMMARY)", placeholder: "Describe the visible damage thoroughly...", isRequired: true, rows: 3 },
                { type: "radiogroup", name: "insurance_status", title: "🛡️ INSURANCE CLAIM STATUS", choices: ["Claimed", "Pending", "Rejected", "N/A"], colCount: 2, isRequired: true },
                { type: "text", name: "repair_cost", title: "🛠️ ESTIMATED REPAIR COST (₹)", inputType: "number", placeholder: "0", min: 0 },
                { type: "text", name: "toeing_cost", title: "🪝 TOWING COST (₹)", inputType: "number", placeholder: "0", min: 0 },
                { type: "text", name: "challan_amount", title: "📜 CHALLAN AMOUNT (₹)", inputType: "number", placeholder: "0", min: 0 },
                { type: "text", name: "fine_amount", title: "💰 OTHER FINE AMOUNT (₹)", inputType: "number", placeholder: "0", min: 0 },
                { type: "comment", name: "comments", title: "📝 ADDITIONAL COMMENTS", placeholder: "Any other operational notes...", rows: 2 }
            ]
        },
        // ---------------------------------------------------------
        // PANEL 4: PHOTOGRAPHIC EVIDENCE
        // ---------------------------------------------------------
        {
            type: "panel",
            name: "photographic_evidence_panel",
            title: "4. PHOTOGRAPHIC EVIDENCE",
            description: "Capture mandatory damage verification. FIR copy required if filed.",
            width: "48%",
            startWithNewLine: false,
            elements: [
                { type: "file", name: "front_vehicle_photo", title: "📸 FRONT VEHICLE PHOTO", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880, isRequired: true },
                { type: "file", name: "back_vehicle_photo", title: "📸 BACK VEHICLE PHOTO", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880, isRequired: true },
                { type: "file", name: "right_vehicle_photo", title: "📸 RIGHT VEHICLE PHOTO", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880, isRequired: true },
                { type: "file", name: "left_vehicle_photo", title: "📸 LEFT VEHICLE PHOTO", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880, isRequired: true },
                { type: "file", name: "fir_document_copy", title: "📄 FIR / POLICE DOCUMENT COPY", allowCameraAccess: true, capture: "environment", storeDataAsText: true, maxSize: 5242880, visibleIf: "{fir_filed} = 'Yes'", isRequired: true }
            ]
        }
    ]
};

// ─────────────────────────────────────────────────────────
// Global SurveyJS State & Initialization
// ─────────────────────────────────────────────────────────
const survey = new Survey.Model(surveyJson);
let accidentRecordId = null; 

$(function () { 
    $("#surveyElement").Survey({ model: survey }); 
});

// ─────────────────────────────────────────────────────────
// Dual-Tab Dashboard Framework (Registry vs Form)
// ─────────────────────────────────────────────────────────
window.showTab = function(tab) {
    var formTab = document.getElementById("tab-form");
    var registryTab = document.getElementById("tab-registry");
    var navForm = document.getElementById("nav-form");
    var navRegistry = document.getElementById("nav-registry");

    if (tab === 'form') {
        if(formTab) formTab.style.display = 'block';
        if(registryTab) registryTab.style.display = 'none';
        if(navForm) navForm.classList.add('lr-tab--active');
        if(navRegistry) navRegistry.classList.remove('lr-tab--active');
    } else if (tab === 'registry') {
        if(formTab) formTab.style.display = 'none';
        if(registryTab) registryTab.style.display = 'block';
        if(navForm) navForm.classList.remove('lr-tab--active');
        if(navRegistry) navRegistry.classList.add('lr-tab--active');
    }
};

// Maintains the LetzRyd live clock functionality in the header
function updateClock() {
    var el = document.getElementById("liveClock");
    if (el) {
        el.textContent = new Date().toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour12: true
        });
    }
}
setInterval(updateClock, 1000);
updateClock();

// ─────────────────────────────────────────────────────────
// Form Management & Record Retrieval
// ─────────────────────────────────────────────────────────
window.startNewAccident = function() {
    accidentRecordId = null;
    survey.clear(true, true);
    updateFormBanner(false, null);
    showTab('form');
    scrollToForm();
};

function scrollToForm() {
    var el = document.getElementById("surveyElement");
    if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function updateFormBanner(editing, identifier) {
    var el = document.querySelector(".lr-fch-desc");
    if (el) {
        el.textContent = editing 
            ? ("Editing existing Accident Record: " + identifier) 
            : "Log vehicle damages, driver details, repair costs, and upload mandatory scene photographs.";
    }
}

// Intercepts the search bar input and hits the FastAPI backend
window.retrieveAccidentRecord = function() {
    var idInput = document.getElementById("accidentIdInput");
    if (!idInput || !idInput.value.trim()) {
        alert("Please enter a valid Accident Report ID.");
        return;
    }
    
    var recordId = parseInt(idInput.value.trim(), 10);
    if (isNaN(recordId)) {
        alert("Record ID must be a valid number.");
        return;
    }
    loadAccidentIntoForm(recordId);
};

// ─────────────────────────────────────────────────────────
// Backend Communication API Framework
// ─────────────────────────────────────────────────────────
function loadAccidentIntoForm(id) {
    fetch("/api/accident/" + id)
        .then(function (r) {
            if (!r.ok) {
                if(r.status === 404) throw new Error("Accident Record not found.");
                throw new Error("Server error occurred.");
            }
            return r.json();
        })
        .then(function (data) {
            accidentRecordId = data.id; 
            survey.data = data; // Automatically populates the 4 panels
            updateFormBanner(true, "#" + accidentRecordId);
            showTab("form");
            scrollToForm();
        })
        .catch(function (err) {
            alert("Record search failed: " + err.message);
            accidentRecordId = null;
            updateFormBanner(false, null);
        });
}

// Safely parses Base64 image data from SurveyJS File components
function extractImage(val) {
    if (!val) return null;
    if (Array.isArray(val) && val.length > 0) {
        var first = val[0];
        return (typeof first === "object" && first.content) ? first.content : String(first);
    }
    if (typeof val === "string" && val.startsWith("data:")) return val;
    return null;
}

// ─────────────────────────────────────────────────────────
// Submit Handler (API POST/PUT Payload Builder)
// ─────────────────────────────────────────────────────────
survey.onComplete.add(function (sender) {
    var d = sender.data;
    
    // Explicit array of image fields to ensure zero data loss or bloat
    const photoFields = [
        "front_vehicle_photo", 
        "back_vehicle_photo", 
        "right_vehicle_photo", 
        "left_vehicle_photo", 
        "fir_document_copy"
    ];

    // Clone standard text/dropdown/numeric data
    var payload = { ...d };
    
    // Process and overwrite photo fields safely into strings
    photoFields.forEach(function(field) {
        if(d[field] !== undefined) {
            payload[field] = extractImage(d[field]);
        } else {
            payload[field] = null;
        }
    });

    // Dynamic routing: POST for new records, PUT for edits
    var url = accidentRecordId ? ("/api/accident/" + accidentRecordId) : "/api/accident";
    var method = accidentRecordId ? "PUT" : "POST";

    fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    })
    .then(function (r) {
        if (!r.ok) {
            return r.text().then(function (t) { throw new Error(t); });
        }
        return r.json();
    })
    .then(function (result) {
        if (result.success) {
            accidentRecordId = null;
            updateFormBanner(false, null);
            // SurveyJS automatically shows the completedHtml block.
        } else {
            throw new Error("Server processed request but returned success=false.");
        }
    })
    .catch(function (err) {
        console.error("Submission Error Details:", err);
        alert("Failed to securely save accident record: " + err.message);
        survey.clear(true, true);
    });
});

/* ═══════════════════════════════════════════════════════════
   End of LetzRyd Accidents & Incidents Script
═══════════════════════════════════════════════════════════ */