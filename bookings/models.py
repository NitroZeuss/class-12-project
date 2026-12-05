from django.conf import settings
from django.db import models


class Movie(models.Model):
    title = models.CharField(max_length=200)
    genre = models.CharField(max_length=100)
    language = models.CharField(max_length=50, default='English')
    duration_minutes = models.PositiveIntegerField()
    description = models.TextField(blank=True)

    def __str__(self):
        return self.title


class Show(models.Model):
    movie = models.ForeignKey(Movie, on_delete=models.CASCADE, related_name='shows')
    theatre_name = models.CharField(max_length=200)
    show_time = models.DateTimeField()
    price = models.DecimalField(max_digits=8, decimal_places=2)
    total_seats = models.PositiveIntegerField(default=50)
    available_seats = models.PositiveIntegerField(blank=True)

    def save(self, *args, **kwargs):
        if self.available_seats is None:
            self.available_seats = self.total_seats
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.movie.title} - {self.theatre_name} ({self.show_time})"


class Booking(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookings',
        null=True,
        blank=True,
    )
    show = models.ForeignKey(Show, on_delete=models.CASCADE, related_name='bookings')
    customer_name = models.CharField(max_length=150)
    customer_phone = models.CharField(max_length=20)
    seats_booked = models.PositiveIntegerField()
    total_price = models.DecimalField(max_digits=10, decimal_places=2, editable=False)
    booked_at = models.DateTimeField(auto_now_add=True)

    def delete(self, *args, **kwargs):
        # Give the seats back when a booking is cancelled/deleted.
        self.show.available_seats += self.seats_booked
        self.show.save()
        super().delete(*args, **kwargs)

    def __str__(self):
        return f"{self.customer_name} - {self.show.movie.title} ({self.seats_booked} seats)"
