from decimal import Decimal

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Booking, Movie, Show

User = get_user_model()


class MovieTicketBookingAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='rahul',
            email='rahul@example.com',
            password='StrongPassword123!',
        )
        self.other_user = User.objects.create_user(
            username='asha',
            email='asha@example.com',
            password='StrongPassword123!',
        )
        self.movie = Movie.objects.create(
            title='Inception',
            genre='Sci-Fi',
            language='English',
            duration_minutes=148,
            description='Dream heist thriller.',
        )
        self.show = Show.objects.create(
            movie=self.movie,
            theatre_name='PVR Screen 1',
            show_time=timezone.now() + timezone.timedelta(hours=3),
            price=Decimal('250.00'),
            total_seats=10,
        )

    def _get_tokens(self, username='rahul', password='StrongPassword123!'):
        response = self.client.post(
            '/api/auth/jwt/create/',
            {'username': username, 'password': password},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data

    def _auth(self, username='rahul', password='StrongPassword123!', prefix='Bearer'):
        tokens = self._get_tokens(username=username, password=password)
        self.client.credentials(HTTP_AUTHORIZATION=f"{prefix} {tokens['access']}")
        return tokens

    def test_djoser_user_registration_and_jwt_flow(self):
        register_res = self.client.post(
            '/api/auth/users/',
            {
                'username': 'neha',
                'email': 'neha@example.com',
                'password': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(register_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(register_res.data['username'], 'neha')

        token_res = self.client.post(
            '/api/auth/jwt/create/',
            {'username': 'neha', 'password': 'StrongPassword123!'},
            format='json',
        )
        self.assertEqual(token_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', token_res.data)
        self.assertIn('refresh', token_res.data)

        verify_res = self.client.post(
            '/api/auth/jwt/verify/',
            {'token': token_res.data['access']},
            format='json',
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)

        refresh_res = self.client.post(
            '/api/auth/jwt/refresh/',
            {'refresh': token_res.data['refresh']},
            format='json',
        )
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', refresh_res.data)

        # Verify both 'JWT' and 'Bearer' header types work with /api/auth/users/me/
        for prefix in ('JWT', 'Bearer'):
            self.client.credentials(HTTP_AUTHORIZATION=f"{prefix} {refresh_res.data['access']}")
            me_res = self.client.get('/api/auth/users/me/')
            self.assertEqual(me_res.status_code, status.HTTP_200_OK)
            self.assertEqual(me_res.data['username'], 'neha')

    def test_unauthenticated_permissions(self):
        # Public read access for catalog
        self.assertEqual(self.client.get('/api/movies/').status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get('/api/shows/').status_code, status.HTTP_200_OK)

        # Write operations on catalog require authentication
        movie_res = self.client.post(
            '/api/movies/',
            {
                'title': '3 Idiots',
                'genre': 'Comedy/Drama',
                'language': 'Hindi',
                'duration_minutes': 170,
            },
            format='json',
        )
        self.assertEqual(movie_res.status_code, status.HTTP_401_UNAUTHORIZED)

        show_res = self.client.post(
            '/api/shows/',
            {
                'movie': self.movie.id,
                'theatre_name': 'INOX',
                'show_time': (timezone.now() + timezone.timedelta(hours=5)).isoformat(),
                'price': '300.00',
                'total_seats': 20,
            },
            format='json',
        )
        self.assertEqual(show_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # Bookings endpoints require authentication even for GET
        self.assertEqual(self.client.get('/api/bookings/').status_code, status.HTTP_401_UNAUTHORIZED)
        booking_res = self.client.post(
            '/api/bookings/',
            {
                'show': self.show.id,
                'customer_name': 'Rahul',
                'customer_phone': '9876543210',
                'seats_booked': 2,
            },
            format='json',
        )
        self.assertEqual(booking_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_and_list_movies_authenticated(self):
        self._auth(prefix='JWT')
        response = self.client.post(
            '/api/movies/',
            {
                'title': '3 Idiots',
                'genre': 'Comedy/Drama',
                'language': 'Hindi',
                'duration_minutes': 170,
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        list_response = self.client.get('/api/movies/')
        self.assertEqual(list_response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_response.data), 2)

    def test_create_booking_deducts_seats_and_calculates_price(self):
        self._auth()
        response = self.client.post(
            '/api/bookings/',
            {
                'show': self.show.id,
                'customer_name': 'Rahul Sharma',
                'customer_phone': '9876543210',
                'seats_booked': 3,
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(response.data['total_price']), Decimal('750.00'))
        self.assertEqual(response.data['user'], 'rahul')

        self.show.refresh_from_db()
        self.assertEqual(self.show.available_seats, 7)

    def test_cannot_overbook_or_book_zero_seats(self):
        self._auth()
        overbook = self.client.post(
            '/api/bookings/',
            {
                'show': self.show.id,
                'customer_name': 'Asha',
                'customer_phone': '9999999999',
                'seats_booked': 11,
            },
            format='json',
        )
        self.assertEqual(overbook.status_code, status.HTTP_400_BAD_REQUEST)

        zero_seats = self.client.post(
            '/api/bookings/',
            {
                'show': self.show.id,
                'customer_name': 'Asha',
                'customer_phone': '9999999999',
                'seats_booked': 0,
            },
            format='json',
        )
        self.assertEqual(zero_seats.status_code, status.HTTP_400_BAD_REQUEST)

    def test_delete_booking_restores_seats(self):
        self._auth()
        create_res = self.client.post(
            '/api/bookings/',
            {
                'show': self.show.id,
                'customer_name': 'Neha',
                'customer_phone': '9000000001',
                'seats_booked': 2,
            },
            format='json',
        )
        booking_id = create_res.data['id']

        delete_res = self.client.delete(f'/api/bookings/{booking_id}/')
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)

        self.show.refresh_from_db()
        self.assertEqual(self.show.available_seats, 10)

    def test_booking_isolation_between_users_and_staff_access(self):
        self._auth(username='rahul')
        rahul_booking = self.client.post(
            '/api/bookings/',
            {
                'show': self.show.id,
                'customer_name': 'Rahul',
                'customer_phone': '9876543210',
                'seats_booked': 2,
            },
            format='json',
        ).data

        self._auth(username='asha')
        asha_booking = self.client.post(
            '/api/bookings/',
            {
                'show': self.show.id,
                'customer_name': 'Asha',
                'customer_phone': '9999999999',
                'seats_booked': 1,
            },
            format='json',
        ).data

        # Asha only sees her own booking
        list_res = self.client.get('/api/bookings/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual([b['id'] for b in list_res.data], [asha_booking['id']])

        # Asha cannot cancel Rahul's booking
        del_other = self.client.delete(f"/api/bookings/{rahul_booking['id']}/")
        self.assertEqual(del_other.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Booking.objects.filter(id=rahul_booking['id']).exists())

        # Staff user sees all bookings
        User.objects.create_user(
            username='adminuser',
            email='admin@example.com',
            password='StrongPassword123!',
            is_staff=True,
        )
        self._auth(username='adminuser')
        staff_list = self.client.get('/api/bookings/')
        self.assertEqual(staff_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(staff_list.data), 2)
