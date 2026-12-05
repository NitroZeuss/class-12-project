import os
import sys
import random
from datetime import timedelta
from decimal import Decimal
import django

# 1. Setup Django Environment
# Replace 'your_project_name' with the folder name containing settings.py
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cinibook.settings')
django.setup()

from django.utils import timezone
# Replace 'your_app_name' with the app name where your models live
from bookings.models import Movie, Show, Booking


def populate():
    print("Clearing old data...")
    Booking.objects.all().delete()
    Show.objects.all().delete()
    Movie.objects.all().delete()

    print("Creating unhinged movies...")
    movies_data = [
        {
            "title": "Jangal Me Mor Nacha Kisne Dekha?",
            "genre": "Erotic Wildlife Thriller",
            "language": "Hindi",
            "duration_minutes": 142,
            "description": "Deep in the dense woods of Madhya Pradesh, a rogue peacock breaks all moral boundaries. Nobody saw him dance, except one traumatized forest ranger with a telephoto lens."
        },
        {
            "title": "Bhabhi Ji Ghar Par Hain, Bhaiya Office Mein",
            "genre": "Steamy Domestic Noir",
            "language": "Hindi",
            "duration_minutes": 128,
            "description": "Every afternoon between 1 PM and 4 PM, the neighborhood plumber, milkman, and Wi-Fi technician mysteriously experience simultaneous emergencies at House No. 69."
        },
        {
            "title": "Fifty Shades of Gobar",
            "genre": "Rural BDSM Drama",
            "language": "Bhojpuri",
            "duration_minutes": 155,
            "description": "A wealthy dairy tycoon introduces a naive city girl to his secret underground dungeon—a high-end organic biogas plant."
        },
        {
            "title": "2 Girls 1 Kulhad",
            "genre": "Psychological Horror",
            "language": "Hinglish",
            "duration_minutes": 95,
            "description": "Two best friends in Old Delhi share a single clay cup of questionable roadside lassi, triggering a hallucinogenic spiral of regret and gastrointestinal chaos."
        },
        {
            "title": "Andheri Raat Mein Diya Tere Haath Mein",
            "genre": "Supernatural Adult Comedy",
            "language": "Hindi",
            "duration_minutes": 134,
            "description": "During a massive power outage in South Mumbai, a Tantrik's cursed oil lamp forces everyone in the building to confess their browser history out loud."
        },
        {
            "title": "Step-Bro, I'm Stuck in the Washing Machine (Thane Edition)",
            "genre": "Sci-Fi Thriller",
            "language": "Marathi",
            "duration_minutes": 110,
            "description": "A malfunctioning front-load IFB washing machine creates a localized wormhole in a 1BHK apartment, trapping a step-sister and three confused delivery guys."
        },
        {
            "title": "Kanta Bai's Secret OnlyFans",
            "genre": "Biographical Crime Drama",
            "language": "Hindi",
            "duration_minutes": 148,
            "description": "By day she sweeps floors in Bandra; by night she makes 40 lakhs a month selling feet pics to silicon valley tech bros."
        },
        {
            "title": "Lulli: The Rise of the Small Giant",
            "genre": "Action / Biopic",
            "language": "Punjabi",
            "duration_minutes": 165,
            "description": "Mocked his entire life for coming up short, one man uses pure stamina, aggressive pelvic thrusts, and raw willpower to conquer the underworld."
        },
        {
            "title": "Choli Ke Peeche Kya Hai? (Spoiler: A Glock 19)",
            "genre": "Action / Espionage",
            "language": "Hindi",
            "duration_minutes": 139,
            "description": "An undercover RAW agent infiltrates a high-profile Delhi wedding, hiding lethal weapons and classified nuclear codes in places customs officials refuse to check."
        },
        {
            "title": "Orgasm Donor",
            "genre": "Medical Thriller",
            "language": "English",
            "duration_minutes": 118,
            "description": "In a dystopian future where stress has rendered humanity numb, one underground black-market surgeon harvests and transplants peak euphoria."
        }
    ]

    created_movies = []
    for data in movies_data:
        movie = Movie.objects.create(**data)
        created_movies.append(movie)
        print(f"  + Added Movie: {movie.title}")

    print("\nScheduling shows...")
    theatres = [
        "PVR: Midnight Gufa (VIP)",
        "INOX: Sanskari Multiplex",
        "Chitra Talkies - Single Screen Balcony",
        "Carnival Cinemas: Backseat Lounge",
        "Gaiety Galaxy - Matinee Special"
    ]

    now = timezone.now()
    created_shows = []

    for movie in created_movies:
        # Create 2 to 4 shows per movie
        for _ in range(random.randint(2, 4)):
            random_days = random.randint(0, 7)
            random_hours = random.choice([11, 14, 18, 21, 23])
            show_time = now + timedelta(days=random_days, hours=random_hours)
            total_seats = random.choice([40, 50, 69, 100])

            show = Show.objects.create(
                movie=movie,
                theatre_name=random.choice(theatres),
                show_time=show_time,
                price=Decimal(random.choice(["150.00", "250.00", "420.00", "690.00"])),
                total_seats=total_seats,
                # available_seats auto-populates via your model's save() method
            )
            created_shows.append(show)

    print(f"  + Created {len(created_shows)} shows.")

    print("\nGenerating bookings...")
    customers = [
        ("Raju Chaturvedi", "9876543210"),
        ("Baburao Ganpatrao Apte", "9820098200"),
        ("Hardik Pandya", "9999969696"),
        ("Sunny L.", "9123456789"),
        ("Pappu Pager", "9811122233"),
        ("Savita Bhabhi", "9000011111"),
        ("Johnny Sins (Consultant)", "9876500000"),
        ("Shaktimaan (Off Duty)", "9988776655"),
        ("Chulbul Pandey", "9112233445"),
        ("Bulla (Rakhta Hoon Khulla)", "9777788888")
    ]

    booking_count = 0
    for show in created_shows:
        # Add 1 to 3 bookings per show
        for _ in range(random.randint(1, 3)):
            seats = random.randint(1, 6)
            if show.available_seats >= seats:
                cust_name, cust_phone = random.choice(customers)
                total = show.price * Decimal(seats)

                # Create booking
                Booking.objects.create(
                    show=show,
                    customer_name=cust_name,
                    customer_phone=cust_phone,
                    seats_booked=seats,
                    total_price=total
                )

                # Manually deduct available_seats since Booking.save() doesn't do it in your model
                show.available_seats -= seats
                show.save()
                booking_count += 1

    print(f"  + Created {booking_count} bookings and updated seat counts.")
    print("\nDatabase successfully seeded!")


if __name__ == '__main__':
    populate()