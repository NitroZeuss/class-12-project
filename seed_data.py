
import os
import random
from datetime import timedelta
from decimal import Decimal

import django

# 1. Setup Django Environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cinibook.settings')
django.setup()

from django.utils import timezone
from bookings.models import Movie, Show, Booking


def populate():
    print("Clearing old data...")

    Booking.objects.all().delete()
    Show.objects.all().delete()
    Movie.objects.all().delete()

    print("Creating family-friendly Hollywood movies...")

    movies_data = [
        {
            "title": "The Lion King",
            "genre": "Animation / Adventure / Drama",
            "language": "English",
            "duration_minutes": 118,
            "description": "A young lion prince named Simba must find the courage to reclaim his kingdom and embrace his destiny after the tragic loss of his father."
        },
        {
            "title": "Finding Nemo",
            "genre": "Animation / Adventure / Comedy",
            "language": "English",
            "duration_minutes": 100,
            "description": "An overprotective clownfish travels across the ocean with a forgetful friend to find his missing son, discovering the true meaning of courage and family."
        },
        {
            "title": "Toy Story",
            "genre": "Animation / Comedy / Family",
            "language": "English",
            "duration_minutes": 81,
            "description": "When a new space ranger toy arrives, Woody and the other toys embark on an unforgettable adventure filled with friendship, jealousy, and teamwork."
        },
        {
            "title": "Harry Potter and the Philosopher's Stone",
            "genre": "Fantasy / Adventure",
            "language": "English",
            "duration_minutes": 152,
            "description": "An ordinary boy discovers that he is a wizard and begins an extraordinary journey at Hogwarts School of Witchcraft and Wizardry."
        },
        {
            "title": "Home Alone",
            "genre": "Comedy / Family",
            "language": "English",
            "duration_minutes": 103,
            "description": "When eight-year-old Kevin is accidentally left home alone during Christmas, he must protect his house from two clumsy burglars using hilarious traps."
        },
        {
            "title": "Inside Out",
            "genre": "Animation / Comedy / Family",
            "language": "English",
            "duration_minutes": 95,
            "description": "Inside the mind of a young girl, five emotions work together to help her navigate the challenges of growing up and moving to a new city."
        },
        {
            "title": "The Incredibles",
            "genre": "Animation / Action / Adventure",
            "language": "English",
            "duration_minutes": 115,
            "description": "A family of superheroes tries to live an ordinary life until a mysterious mission brings them together to save the world."
        },
        {
            "title": "Kung Fu Panda",
            "genre": "Animation / Action / Comedy",
            "language": "English",
            "duration_minutes": 92,
            "description": "An unlikely panda becomes the chosen Dragon Warrior and trains in kung fu to protect his valley from a dangerous enemy."
        },
        {
            "title": "The Jungle Book",
            "genre": "Adventure / Family / Fantasy",
            "language": "English",
            "duration_minutes": 106,
            "description": "A young boy raised by wolves explores the jungle with his animal friends while discovering the importance of courage, friendship, and belonging."
        },
        {
            "title": "Coco",
            "genre": "Animation / Adventure / Family",
            "language": "English",
            "duration_minutes": 105,
            "description": "A young aspiring musician travels to the Land of the Dead and uncovers the beautiful story of his family's history and musical heritage."
        }
    ]

    created_movies = []

    for data in movies_data:
        movie = Movie.objects.create(**data)
        created_movies.append(movie)
        print(f"  + Added Movie: {movie.title}")

    print("\nScheduling shows...")

    theatres = [
        "PVR Cinemas - Screen 1",
        "INOX Multiplex - Screen 2",
        "Cinepolis - Gold Class",
        "Miraj Cinemas - Screen 3",
        "Carnival Cinemas - Screen 4"
    ]

    now = timezone.now()
    created_shows = []

    for movie in created_movies:

        # Create 2 to 4 shows per movie
        for _ in range(random.randint(2, 4)):

            random_days = random.randint(0, 7)
            random_hours = random.choice([10, 12, 14, 17, 19, 21])

            show_time = now + timedelta(
                days=random_days,
                hours=random_hours
            )

            total_seats = random.choice([40, 50, 80, 100])

            show = Show.objects.create(
                movie=movie,
                theatre_name=random.choice(theatres),
                show_time=show_time,
                price=Decimal(
                    random.choice([
                        "150.00",
                        "180.00",
                        "200.00",
                        "250.00",
                        "300.00"
                    ])
                ),
                total_seats=total_seats,
            )

            created_shows.append(show)

    print(f"  + Created {len(created_shows)} shows.")

    print("\nGenerating bookings...")

    customers = [
        ("Rahul Sharma", "9876543210"),
        ("Priya Verma", "9820098200"),
        ("Amit Patel", "9999969696"),
        ("Sneha Deshmukh", "9123456789"),
        ("Rohan Gupta", "9811122233"),
        ("Ananya Singh", "9000011111"),
        ("Karan Mehta", "9876500000"),
        ("Neha Joshi", "9988776655"),
        ("Arjun Kumar", "9112233445"),
        ("Pooja Kulkarni", "9777788888")
    ]

    booking_count = 0

    for show in created_shows:

        # Add 1 to 3 bookings per show
        for _ in range(random.randint(1, 3)):

            seats = random.randint(1, 6)

            if show.available_seats >= seats:

                cust_name, cust_phone = random.choice(customers)

                total = show.price * Decimal(seats)

                Booking.objects.create(
                    show=show,
                    customer_name=cust_name,
                    customer_phone=cust_phone,
                    seats_booked=seats,
                    total_price=total
                )

                # Deduct booked seats
                show.available_seats -= seats
                show.save()

                booking_count += 1

    print(
        f"  + Created {booking_count} bookings "
        "and updated seat counts."
    )

    print("\n====================================")
    print("DATABASE SUCCESSFULLY SEEDED!")
    print("====================================")
    print(f"Movies Created: {len(created_movies)}")
    print(f"Shows Created: {len(created_shows)}")
    print(f"Bookings Created: {booking_count}")


if __name__ == '__main__':
    populate()
