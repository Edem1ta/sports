# ⚽ SportBook — Sports Facility Booking Web App

A full-stack **Business Scheduling** assignment project.

| Layer   | Technology                                  |
| ------- | ------------------------------------------- |
| Backend | Python · Django · Django REST Framework · SQLite · JWT |
| Frontend| React · Vite · Tailwind CSS · Axios          |

The frontend talks to the backend **only through REST APIs** — there is no
hardcoded booking data anywhere. Every booking, slot, review and statistic is
read from or written to the Django API.

---

## Demo accounts (created by the seed script)

| Role            | Username | Password     |
| --------------- | -------- | ------------ |
| Customer        | `customer` | `customer123` |
| Facility Owner  | `owner`    | `owner123`    |
| Admin (Django)  | `admin`    | `admin123`    |

---

## 1. Run the backend (Django REST API, port 8000)

```bash
cd backend

# create & activate the virtual env (first time only)
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# install dependencies (first time only)
pip install -r requirements.txt

# create the database tables + demo data
python manage.py migrate
python seed.py                  # demo users, 6 facilities, bookings, reviews

# start the API server
python manage.py runserver
```

The API is now at `http://localhost:8000/api/`.

### Available API endpoints

```
POST   /api/auth/register/          create account  {username, email, password, password2, role}
POST   /api/auth/login/             get JWT tokens  {username, password}
POST   /api/auth/refresh/           refresh the access token
GET    /api/auth/me/                current user (JWT required)

GET    /api/facilities/             list (filters: ?sport= & ?search= & ?owner=)
POST   /api/facilities/             create facility (owner role, multipart for image)
GET    /api/facilities/<id>/        detail
PATCH  /api/facilities/<id>/        edit (owner only)
DELETE /api/facilities/<id>/        delete (owner only)

GET    /api/bookings/slots/?facility=<id>&date=YYYY-MM-DD   free slots for a day
POST   /api/bookings/               create booking {facility, date, start_time, end_time}
GET    /api/bookings/?status=upcoming | history             customer's / owner's bookings
POST   /api/bookings/<id>/cancel/   cancel a booking
GET    /api/bookings/stats/         revenue statistics (owner only)

GET    /api/reviews/?facility=<id>  list reviews
POST   /api/reviews/                create review {facility, rating, comment}
                                    (customer with a completed past booking)
```

---

## 2. Run the frontend (React + Vite, port 5173)

```bash
cd frontend

npm install        # first time only
npm run dev
```

Open **http://localhost:5173**. The Vite dev server proxies `/api` and
`/media` to Django on port 8000, so you don't need to configure CORS or
absolute URLs.

---

## 3. What each user can do

### Customer
- Browse / search / filter facilities (all sports, price, location)
- Open a facility, pick a **date**, see **only the free time slots** returned
  by the API, choose a duration, see the **total price**, confirm
- View **upcoming bookings** and **history** in the dashboard, **cancel**
  upcoming bookings
- **Rate & review** a facility after a completed booking (max once per facility)

### Facility Owner
- **Create / edit / delete** facilities (name, sport, location, description,
  price/hour, opening & closing hours, image upload)
- Dashboard with **revenue statistics** (total, last 30 days, bookings counts)
- See upcoming bookings and history for own facilities, cancel bookings

---

## 4. How double booking is prevented

1. The serialiser's `validate()` rejects any new booking whose time range
   **overlaps** an existing `confirmed`/`completed` booking:
   `existing.start < new.end AND existing.end > new.start` — this catches
   *partial* overlaps too, not just identical slots.
2. On create the overlap check is repeated inside a transaction with
   `select_for_update()`, so two simultaneous requests cannot both book the
   same slot.
3. Guests browsing availability get pre-computed free slots from
   `GET /api/bookings/slots/`, so the UI never even offers a taken slot.

There is deliberately **no** `unique_together` on the slot — it would block
rebooking a slot after a booking was cancelled.

---

## 5. Project structure

```
sportbook/
├── backend/
│   ├── config/            # Django project settings + root urls
│   ├── accounts/          # custom User (role: customer/owner), register/login/me
│   ├── facilities/        # Facility model, CRUD API, owner permissions
│   ├── bookings/          # Booking model, slots API, overlap validation, stats
│   ├── reviews/           # Review model, gated on completed booking
│   ├── requirements.txt
│   └── seed.py            # demo data
└── frontend/
    ├── src/
    │   ├── api.js                  # axios + JWT interceptor + refresh
    │   ├── context/AuthContext.jsx # login/register/logout state
    │   ├── components/             # Navbar, FacilityCard, StarRating, ProtectedRoute
    │   └── pages/                  # Home, Login, Register, Facilities,
    │                               # FacilityDetail, Booking, Dashboard, OwnerDashboard
    ├── vite.config.js              # dev proxy → localhost:8000
    └── package.json
```

---

## 6. Useful commands

```bash
# Django admin at http://localhost:8000/admin/  (admin/admin123)
python manage.py createsuperuser

# reset the demo database
rm backend/db.sqlite3 && rm -rf backend/media && python manage.py migrate && python seed.py

# run the API test script (end-to-end checks of every endpoint)
bash backend/test_api.sh
```
git config --global user.email "dukeedemita@gmail.com"
  git config --global user.name "
Edem1ta"
