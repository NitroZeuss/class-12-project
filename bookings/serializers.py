from rest_framework import serializers

from .models import Booking, Movie, Show


class MovieSerializer(serializers.ModelSerializer):
    class Meta:
        model = Movie
        fields = '__all__'


class ShowSerializer(serializers.ModelSerializer):
    class Meta:
        model = Show
        fields = '__all__'


class BookingSerializer(serializers.ModelSerializer):
    user = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = Booking
        fields = '__all__'
        read_only_fields = ['user', 'total_price', 'booked_at']

    def create(self, validated_data):
        show = validated_data['show']
        seats = validated_data['seats_booked']

        if seats <= 0:
            raise serializers.ValidationError("Seats booked must be at least 1.")
        if seats > show.available_seats:
            raise serializers.ValidationError(f"Only {show.available_seats} seats available.")

        show.available_seats -= seats
        show.save()

        validated_data['total_price'] = show.price * seats
        return super().create(validated_data)
