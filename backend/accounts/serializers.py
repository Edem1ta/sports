from rest_framework import serializers

from .models import CustomUser


class RegisterSerializer(serializers.ModelSerializer):
    """Create a new account. `password2` must match `password`."""

    password = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = CustomUser
        fields = ["id", "username", "email", "password", "password2", "role"]

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("password2")
        password = validated_data.pop("password")
        user = CustomUser(**validated_data)
        user.set_password(password)  # hash, never store plain text
        user.save()
        return user


class UserSerializer(serializers.ModelSerializer):
    """Safe representation of a user, used by /auth/me."""

    class Meta:
        model = CustomUser
        fields = ["id", "username", "email", "role", "first_name", "last_name"]
