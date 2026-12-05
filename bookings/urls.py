from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import BookingViewSet, MovieViewSet, ShowViewSet

router = DefaultRouter()
router.register(r'movies', MovieViewSet, basename='movie')
router.register(r'shows', ShowViewSet, basename='show')
router.register(r'bookings', BookingViewSet, basename='booking')

urlpatterns = [
    path('', include(router.urls)),
]
