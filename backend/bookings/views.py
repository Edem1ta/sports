from datetime import datetime, timedelta

from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from facilities.models import Facility
from .models import Booking
from .serializers import BookingSerializer


def complete_past_bookings(queryset):
    """Helper: confirmed bookings whose date has passed become 'completed'."""
    return queryset.filter(
        date__lt=timezone.localdate(), status=Booking.Status.CONFIRMED
    ).update(status=Booking.Status.COMPLETED)


class BookingViewSet(viewsets.ModelViewSet):
    """Bookings are private: customers see their own, owners see their facilities'."""

    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        # The /slots/ endpoint must be public so anyone can browse availability
        if self.action == "slots":
            return [permissions.AllowAny()]
        return super().get_permissions()

    def get_queryset(self):
        user = self.request.user
        qs = Booking.objects.select_related("facility", "customer")
        if user.role == "owner":
            qs = qs.filter(facility__owner=user)
        else:
            qs = qs.filter(customer=user)

        # Housekeeping: finish past confirmed bookings so customers can review them
        complete_past_bookings(qs)

        today = timezone.localdate()
        status_param = self.request.query_params.get("status")

        # Dashboard views: upcoming = confirmed + not in the past yet
        if status_param == "upcoming":
            qs = qs.filter(
                date__gte=today, status=Booking.Status.CONFIRMED
            ).order_by("date", "start_time")
        elif status_param == "history":
            qs = qs.filter(
                Q(status__in=[Booking.Status.CANCELLED, Booking.Status.COMPLETED])
                | Q(date__lt=today)
            ).order_by("-date", "-start_time")
        return qs

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        """POST /api/bookings/<id>/cancel/ — customer or owner cancels a booking."""
        booking = self.get_object()
        if booking.status == Booking.Status.CANCELLED:
            return Response(
                {"detail": "This booking is already cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if booking.date < timezone.localdate():
            return Response(
                {"detail": "You cannot cancel a booking for a past date."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        booking.status = Booking.Status.CANCELLED
        booking.save(update_fields=["status"])
        return Response(BookingSerializer(booking).data)

    @action(detail=False, methods=["get"], url_path="slots")
    def slots(self, request):
        """GET /api/bookings/slots/?facility=<id>&date=YYYY-MM-DD
        Returns every free whole-hour slot for that day."""
        facility_id = request.query_params.get("facility")
        date_str = request.query_params.get("date")
        if not facility_id or not date_str:
            return Response(
                {"detail": "Query parameters 'facility' and 'date' are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            facility = Facility.objects.get(pk=facility_id)
            date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except (Facility.DoesNotExist, ValueError):
            return Response(
                {"detail": "Invalid facility id or date (use YYYY-MM-DD)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if date < timezone.localdate():
            return Response(
                {"detail": "You cannot view availability for a past date."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Build every whole-hour slot between opening and closing
        slots = []
        slot_start = facility.opening_time
        while slot_start < facility.closing_time:
            slot_end = (datetime.combine(date, slot_start) + timedelta(hours=1)).time()
            slots.append(
                {"start": slot_start.strftime("%H:%M"), "end": slot_end.strftime("%H:%M")}
            )
            slot_start = slot_end

        # Mark which slots are already taken (overlap check again, full ranges)
        booked_ranges = [
            (b.start_time, b.end_time)
            for b in Booking.objects.filter(
                facility=facility,
                date=date,
                status__in=[Booking.Status.CONFIRMED, Booking.Status.COMPLETED],
            )
        ]

        available = []
        for slot in slots:
            s = datetime.strptime(slot["start"], "%H:%M").time()
            e = datetime.strptime(slot["end"], "%H:%M").time()
            if not any(s < b_end and e > b_start for b_start, b_end in booked_ranges):
                available.append(slot)
        return Response(available)

    @action(detail=False, methods=["get"], url_path="stats")
    def stats(self, request):
        """GET /api/bookings/stats/ — revenue statistics for facility owners."""
        user = request.user
        if user.role != "owner":
            return Response(
                {"detail": "Only facility owners can view statistics."},
                status=status.HTTP_403_FORBIDDEN,
            )
        qs = Booking.objects.filter(facility__owner=user)
        complete_past_bookings(qs)

        today = timezone.localdate()
        active = qs.exclude(status=Booking.Status.CANCELLED)
        past_30 = today - timedelta(days=30)

        def money(queryset):
            total = queryset.aggregate(total=Sum("total_price"))["total"]
            return float(total) if total is not None else 0.0

        return Response(
            {
                "total_bookings": active.count(),
                "upcoming_bookings": active.filter(date__gte=today).count(),
                "completed_bookings": active.filter(
                    status=Booking.Status.COMPLETED
                ).count(),
                "cancelled_bookings": qs.filter(
                    status=Booking.Status.CANCELLED
                ).count(),
                "total_revenue": money(active),
                "revenue_last_30_days": money(
                    active.filter(date__gte=past_30)
                ),
                "facility_count": user.facilities.count(),
            }
        )
