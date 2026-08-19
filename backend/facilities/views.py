from django.db.models import Q
from rest_framework import permissions, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

from .models import Facility
from .permissions import IsOwnerOrReadOnly
from .serializers import FacilitySerializer


class FacilityViewSet(viewsets.ModelViewSet):
    """
    Full CRUD for facilities.

    Query parameters for browsing:
      /api/facilities/?sport=tennis
      /api/facilities/?search=green
      /api/facilities/?owner=<user_id>
    """

    queryset = Facility.objects.all().select_related("owner").prefetch_related("reviews")
    serializer_class = FacilitySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    # MultiPartParser + FormParser let the frontend upload an image with the form data
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        qs = super().get_queryset()
        sport = self.request.query_params.get("sport")
        search = self.request.query_params.get("search")
        owner = self.request.query_params.get("owner")
        if sport:
            qs = qs.filter(sport_type=sport)
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(location__icontains=search)
                | Q(description__icontains=search)
            )
        if owner:
            qs = qs.filter(owner_id=owner)
        return qs

    def perform_create(self, serializer):
        # the logged-in user automatically becomes the owner of the facility
        serializer.save(owner=self.request.user)
