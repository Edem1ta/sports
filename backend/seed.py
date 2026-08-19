"""
Demo data for the SportBook assignment.

Run:  python manage.py seed

Creates:
  • demo customer  : customer / customer123
  • demo owner     : owner / owner123
  • superuser      : admin / admin123
  • 6 facilities with images + a few past/upcoming bookings and reviews
"""
import os
from datetime import date, time, timedelta

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from accounts.models import CustomUser  # noqa: E402
from bookings.models import Booking  # noqa: E402
from facilities.models import Facility  # noqa: E402
from reviews.models import Review  # noqa: E402

# Lightweight SVG placeholders uploaded as real ImageField files
SVGS = {
    "football": """<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'><rect width='800' height='500' fill='#16a34a'/><circle cx='400' cy='250' r='120' fill='none' stroke='white' stroke-width='8'/><rect x='20' y='190' width='90' height='120' fill='none' stroke='white' stroke-width='8'/><rect x='690' y='190' width='90' height='120' fill='none' stroke='white' stroke-width='8'/><text x='400' y='475' font-size='34' fill='white' text-anchor='middle' font-family='sans-serif'>Football Pitch</text></svg>""",
    "basketball": """<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'><rect width='800' height='500' fill='#d97706'/><circle cx='400' cy='250' r='140' fill='none' stroke='white' stroke-width='6'/><line x1='400' y1='110' x2='400' y2='390' stroke='white' stroke-width='6'/><circle cx='400' cy='250' r='14' fill='white'/><text x='400' y='475' font-size='34' fill='white' text-anchor='middle' font-family='sans-serif'>Basketball Court</text></svg>""",
    "tennis": """<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'><rect width='800' height='500' fill='#1d4ed8'/><rect x='140' y='80' width='520' height='340' fill='none' stroke='white' stroke-width='6'/><line x1='400' y1='80' x2='400' y2='420' stroke='white' stroke-width='6'/><line x1='140' y1='250' x2='660' y2='250' stroke='white' stroke-width='6'/><text x='400' y='475' font-size='34' fill='white' text-anchor='middle' font-family='sans-serif'>Tennis Court</text></svg>""",
    "volleyball": """<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'><rect width='800' height='500' fill='#e11d48'/><rect x='120' y='100' width='560' height='300' fill='none' stroke='white' stroke-width='6'/><line x1='400' y1='100' x2='400' y2='400' stroke='white' stroke-width='10'/><circle cx='400' cy='250' r='36' fill='white'/><text x='400' y='475' font-size='34' fill='white' text-anchor='middle' font-family='sans-serif'>Volleyball Court</text></svg>""",
    "badminton": """<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'><rect width='800' height='500' fill='#0369a1'/><rect x='100' y='140' width='600' height='220' fill='none' stroke='white' stroke-width='6'/><line x1='400' y1='140' x2='400' y2='360' stroke='white' stroke-width='6'/><text x='400' y='475' font-size='34' fill='white' text-anchor='middle' font-family='sans-serif'>Badminton Hall</text></svg>""",
    "swimming": """<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'><rect width='800' height='500' fill='#0ea5e9'/><rect x='120' y='160' width='560' height='200' fill='#bae6fd' stroke='white' stroke-width='6'/><line x1='120' y1='235' x2='680' y2='235' stroke='white' stroke-width='4'/><line x1='200' y1='160' x2='200' y2='360' stroke='white' stroke-width='4'/><text x='400' y='475' font-size='34' fill='white' text-anchor='middle' font-family='sans-serif'>Swimming Pool</text></svg>""",
}


def make_facility_image(name):
    from django.core.files.base import ContentFile

    facility = Facility(name=name)  # dummy instance just to build an upload path
    content = SVGS[name].encode()
    return ContentFile(content, name=f"{name}.svg")


def run():
    print("Creating users...")
    customer, _ = CustomUser.objects.get_or_create(
        username="customer",
        defaults={"email": "customer@demo.com", "role": CustomUser.Role.CUSTOMER},
    )
    customer.set_password("customer123")
    customer.save()

    owner, _ = CustomUser.objects.get_or_create(
        username="owner",
        defaults={"email": "owner@demo.com", "role": CustomUser.Role.OWNER},
    )
    owner.set_password("owner123")
    owner.save()

    admin, _ = CustomUser.objects.get_or_create(
        username="admin",
        defaults={"email": "admin@demo.com", "role": CustomUser.Role.OWNER, "is_staff": True, "is_superuser": True},
    )
    admin.set_password("admin123")
    admin.save()

    print("Creating facilities...")
    specs = [
        ("Greenfield Football Pitch", "football", "North Campus Sports Zone", "Full-size 11-a-side grass pitch with floodlights and changing rooms.", 40, time(8, 0), time(22, 0)),
        ("City Basketball Arena", "basketball", "12 Main Street, Downtown", "Indoor hardwood court, professional hoops, good for 5v5 games.", 25, time(9, 0), time(23, 0)),
        ("Sunset Tennis Club", "tennis", "5 Riverbank Road", "Two outdoor clay courts with nets and benches provided.", 20, time(7, 0), time(21, 0)),
        ("Beachside Volleyball Court", "volleyball", "Bayview Beach Park", "Sand court, free parking nearby, nets included.", 18, time(8, 0), time(20, 0)),
        ("Smash Badminton Hall", "badminton", "22 Old Mill Lane", "Four indoor courts, rackets can be rented on site.", 15, time(10, 0), time(22, 0)),
        ("AquaFit Swimming Pool", "swimming", "3 Lakeview Avenue", "25m heated pool with lanes, locker rooms and showers.", 30, time(6, 0), time(20, 0)),
    ]

    facilities = []
    for name, sport, location, desc, price, opening, closing in specs:
        fac, created = Facility.objects.get_or_create(
            owner=owner,
            name=name,
            defaults={
                "sport_type": sport,
                "location": location,
                "description": desc,
                "price_per_hour": price,
                "opening_time": opening,
                "closing_time": closing,
            },
        )
        if created:
            fac.image.save(f"{sport}.svg", make_facility_image(sport), save=True)
        facilities.append(fac)

    print("Creating bookings...")
    today = date.today()
    booking_specs = [
        # (facility, day_delta, start, end, status)
        (facilities[0], -3, time(18, 0), time(20, 0), Booking.Status.COMPLETED),
        (facilities[1], -2, time(10, 0), time(11, 0), Booking.Status.CANCELLED),
        (facilities[2], +1, time(9, 0), time(10, 0), Booking.Status.CONFIRMED),
        (facilities[3], +2, time(16, 0), time(18, 0), Booking.Status.CONFIRMED),
        (facilities[4], -2, time(12, 0), time(13, 0), Booking.Status.COMPLETED),
        (facilities[5], -1, time(7, 0), time(8, 0), Booking.Status.COMPLETED),
    ]
    for fac, delta, start, end, status in booking_specs:
        day = today + timedelta(days=delta)
        hours = (end.hour - start.hour) or 1
        price = fac.price_per_hour * hours
        _, created = Booking.objects.get_or_create(
            customer=customer,
            facility=fac,
            date=day,
            start_time=start,
            defaults={"end_time": end, "total_price": price, "status": status},
        )

    print("Creating reviews...")
    Review.objects.get_or_create(
        customer=customer,
        facility=facilities[0],
        defaults={"rating": 5, "comment": "Great pitch, floodlights are excellent for evening games!"},
    )
    Review.objects.get_or_create(
        customer=customer,
        facility=facilities[5],
        defaults={"rating": 4, "comment": "Clean pool and friendly staff, quite busy on weekends."},
    )

    print("Done! Demo logins:")
    print("  Customer: customer / customer123")
    print("  Owner   : owner / owner123")
    print("  Admin   : admin / admin123")


if __name__ == "__main__":
    run()
