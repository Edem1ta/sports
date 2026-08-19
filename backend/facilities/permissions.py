from rest_framework import permissions


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Facility permissions:
      - anyone (logged in or not) can READ facilities
      - only users with the `owner` role can CREATE a facility
      - only the facility's own owner can EDIT/DELETE it
    """

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return (
            request.user.is_authenticated and request.user.role == "owner"
        )

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.owner == request.user
