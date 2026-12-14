# ✈️ ROAMLY
### AI-Powered Personalized Travel Itinerary Planner

**Explore More. Plan Smarter. Travel Better.**

Roamly brings intelligent travel planning into one place. From discovering destinations to generating personalized itineraries and organizing packing lists, Roamly helps turn travel ideas into well-organized journeys.

Powered by Google Gemini AI, the application creates customized travel experiences based on destination, budget, duration, interests, number of travellers, and preferred travel pace.

---

## 🌍 Explore Roamly

| Project Resource | Access |
|---|---|
| 🌐 Live Application | [Launch Roamly](https://roamly-travel-planner-9cvy8r3ry-roamly-project.vercel.app/) |
| 📂 Source Code | [GitHub Repository](https://github.com/faariah-siddiqui/roamly-travel-planner) |
| 📘 Project Documentation | [View Documentation](https://docs.google.com/document/d/1p-FZRaM0Ni7ypc-TArQOs2tsI13qnM6a/edit?usp=sharing) |
| 🎬 Project Demo | [Watch Demonstration Video](https://drive.google.com/file/d/1s9_JCUFqJ7sPmUSyZVxpLbKk2-d-3U3R/view?usp=drivesdk) |
| ⚙️ Backend API | [Explore Swagger Documentation](https://roamly-travel-planner.onrender.com/docs) |

---

## ✨ What Makes Roamly Special?

Roamly combines multiple travel-planning functionalities into a single platform.

### 🧭 Intelligent Trip Planning

- **Personalized Itinerary Generation:** Creates day-wise travel plans using Gemini AI based on individual preferences.
- **AI Itinerary Refinement:** Allows travellers to modify existing plans through additional instructions.
- **Destination Discovery:** Suggests five destinations based on user preferences.
- **Smart Travel Preferences:** Considers budget, duration, interests, number of travellers, and travel pace.

### 🎒 Travel Organization

- **Saved Trips:** Save and access previously generated itineraries.
- **Trip Management:** Edit, view, delete, and share saved journeys.
- **PDF Export:** Download travel itineraries for convenient access.
- **AI Packing Assistant:** Generates packing checklists based on destination, duration, and season.
- **Packing Progress:** Track packed items and manage saved packing lists.

### 📊 Your Personal Travel Space

- Personalized travel dashboard.
- Overview of saved trips and unique destinations.
- Planned travel-day statistics.
- Recently planned journeys.

---

## 🧰 Built With

| Layer | Technologies |
|---|---|
| User Interface | React.js, Vite, JavaScript, CSS |
| Server-Side Development | Python, FastAPI |
| Database | Supabase (PostgreSQL) |
| User Authentication | Supabase Auth |
| AI Integration | Google Gemini AI |
| API Communication | REST APIs, Axios |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Development Tools | Visual Studio Code, Git, GitHub |

---

## 🏛️ Application Architecture

Roamly uses a client-server architecture to connect the user interface with backend services, AI capabilities, and persistent storage.

| Component | Responsibility |
|---|---|
| React + Vite | Displays the interface and handles user interactions. |
| FastAPI | Processes requests and manages backend operations. |
| Gemini AI | Generates itineraries, refinements, and travel recommendations. |
| Supabase | Stores profiles, saved trips, and packing checklists. |
| Supabase Auth | Handles registration, login, and email verification. |

### Travel Planning Workflow

1. The user enters travel preferences through the React interface.
2. The frontend sends the request to the FastAPI backend.
3. The backend processes the request and communicates with Gemini AI when AI generation is required.
4. The generated result is returned to the frontend.
5. Supabase stores relevant saved travel information.
6. Users can manage, refine, share, and download their travel plans.

---

## 🔌 API Reference

Roamly uses RESTful endpoints built with FastAPI for authentication, itinerary management, AI services, and packing checklist operations.

| Feature | Method | Endpoint |
|---|---|---|
| User Registration | POST | `/api/auth/register` |
| User Login | POST | `/api/auth/login` |
| Resend Verification | POST | `/api/auth/resend-verification` |
| Generate Itinerary | POST | `/api/itinerary/generate` |
| Refine Itinerary | POST | `/api/itinerary/refine` |
| Recommend Destinations | POST | `/api/itinerary/recommend-destinations` |
| Generate Packing Checklist | POST | `/api/itinerary/packing-checklist` |
| Save Trip | POST | `/api/saved-trips/save` |
| Retrieve Saved Trips | GET | `/api/saved-trips/` |
| Save Packing List | POST | `/api/packing/save` |
| Retrieve Packing Lists | GET | `/api/packing/saved` |

**Interactive API Explorer:** [Open FastAPI Swagger UI](https://roamly-travel-planner.onrender.com/docs)

---

## 💻 Run Roamly Locally

Want to explore or run the project on your own machine? Follow these steps.

### Requirements

- Python
- Node.js and npm
- Git
- Visual Studio Code

### 1. Get the Source Code

```bash
git clone https://github.com/faariah-siddiqui/roamly-travel-planner.git
cd roamly-travel-planner
```

### 2. Start the Backend

```bash
cd backend
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required Supabase and Gemini AI environment variables using the names expected by the backend code.

Run the FastAPI server:

```bash
uvicorn app.main:app --reload
```

Backend runs at: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend environment variables for backend communication.

Run the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

**Note:** Windows PowerShell users can use `npm.cmd` instead of `npm` if script execution restrictions prevent npm from running.

---

## 🔐 Environment Variables

The application requires configuration for:

- Supabase project URL
- Supabase API key
- Google Gemini API key
- Frontend backend API URL

Use the environment variable names expected by the project code. Keep actual credentials in local environment files and never commit secrets to GitHub.

---

## ☁️ Deployment

Roamly is hosted using cloud platforms:

- **Frontend – Vercel:** Hosts the React application.
- **Backend – Render:** Hosts the FastAPI server.
- **Database – Supabase:** Provides database and authentication services.

The deployed frontend communicates with the hosted backend, which interacts with the AI service and database as required.

---

## 🚀 What's Next?

Roamly can be expanded with additional travel-planning capabilities:

- Live weather information.
- Hotel and flight booking integration.
- Interactive maps and navigation.
- Multi-language support.
- Collaborative trip planning.
- Dedicated mobile application.
- More advanced AI-based personalization.

---

## 👩‍💻 Project Creator

**Faariah Nadeem Siddiqui**

B.Tech – Computer Science and Engineering  
School of Technology and Research  
Dnyaan Prasad Global University

**Academic Year:** 2026–2027

---

*Roamly – Your next journey starts here. ✈️*
