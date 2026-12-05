from django.contrib import admin

from .models import Booking, Movie, Show

admin.site.register(Movie)
admin.site.register(Show)
admin.site.register(Booking)
