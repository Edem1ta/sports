#!/bin/bash
# End-to-end API test for SportBook backend
BASE=http://localhost:8000/api
J='-H Content-Type:application/json'
echo "=== 1. REGISTER new customer ==="
curl -s $J -X POST $BASE/auth/register/ -d '{"username":"newcust","email":"newcust@demo.com","password":"testpass123","password2":"testpass123","role":"customer"}' | head -c 250; echo
echo "=== 2. REGISTER password mismatch (should fail) ==="
curl -s $J -X POST $BASE/auth/register/ -d '{"username":"bad","email":"bad@demo.com","password":"testpass123","password2":"different","role":"customer"}' | head -c 200; echo
echo "=== 3. LOGIN customer ==="
CUST_TOK=$(curl -s $J -X POST $BASE/auth/login/ -d '{"username":"customer","password":"customer123"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['access'])")
echo "token OK (${CUST_TOK:0:20}...)"
echo "=== 4. LOGIN owner ==="
OWN_TOK=$(curl -s $J -X POST $BASE/auth/login/ -d '{"username":"owner","password":"owner123"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['access'])")
echo "token OK (${OWN_TOK:0:20}...)"
echo "=== 5. /auth/me/ with token ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $BASE/auth/me/; echo
echo "=== 6. LIST facilities (public) ==="
curl -s $BASE/facilities/ | python3 -c "import sys,json;d=json.load(sys.stdin);print(len(d),'facilities; first:',d[0]['name'],d[0]['sport_type'],d[0]['price_per_hour'])"
echo "=== 7. FILTER facilities sport=tennis ==="
curl -s "$BASE/facilities/?sport=tennis" | python3 -c "import sys,json;d=json.load(sys.stdin);print([f['name'] for f in d])"
echo "=== 8. SEARCH facilities search=pool ==="
curl -s "$BASE/facilities/?search=pool" | python3 -c "import sys,json;d=json.load(sys.stdin);print([f['name'] for f in d])"
echo "=== 9. CUSTOMER creates facility (should FAIL 403) ==="
curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/facilities/ -d '{"name":"Hack Court","sport_type":"tennis","location":"x","description":"x","price_per_hour":10,"opening_time":"08:00","closing_time":"20:00"}'; echo
echo "=== 10. OWNER creates facility ==="
FAC_ID=$(curl -s -H "Authorization: Bearer $OWN_TOK" $J -X POST $BASE/facilities/ -d '{"name":"Test Arena","sport_type":"basketball","location":"Test Street 1","description":"Auto-created test facility","price_per_hour":22,"opening_time":"09:00","closing_time":"18:00"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['id'])")
echo "created facility id=$FAC_ID"
echo "=== 11. OWNER edits own facility ==="
curl -s -H "Authorization: Bearer $OWN_TOK" $J -X PATCH $BASE/facilities/$FAC_ID/ -d '{"price_per_hour":25}' | python3 -c "import sys,json;print('new price:',json.load(sys.stdin)['price_per_hour'])"
echo "=== 12. OWNER edits with invalid hours (should FAIL) ==="
curl -s -H "Authorization: Bearer $OWN_TOK" $J -X PATCH $BASE/facilities/$FAC_ID/ -d '{"opening_time":"20:00","closing_time":"09:00"}' | head -c 200; echo
echo "=== 13. AVAILABLE SLOTS for facility 1 tomorrow ==="
TOMORROW=$(python3 -c "from datetime import date,timedelta;print(date.today()+timedelta(days=1))")
SLOTS=$(curl -s "$BASE/bookings/slots/?facility=1&date=$TOMORROW")
echo "$SLOTS" | python3 -c "import sys,json;d=json.load(sys.stdin);print(len(d),'slots:',[s['start'] for s in d])"
echo "=== 14. BOOK slot 10:00-11:00 (customer) ==="
BOOK_ID=$(curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/bookings/ -d "{\"facility\":1,\"date\":\"$TOMORROW\",\"start_time\":\"10:00\",\"end_time\":\"11:00\"}" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['id'])")
echo "booking id=$BOOK_ID"
echo "=== 15. DOUBLE BOOKING same slot (should FAIL 400) ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/bookings/ -d "{\"facility\":1,\"date\":\"$TOMORROW\",\"start_time\":\"10:00\",\"end_time\":\"11:00\"}"; echo
echo "=== 16. OVERLAPPING slot 10:00-12:00 (should FAIL - partial overlap) ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/bookings/ -d "{\"facility\":1,\"date\":\"$TOMORROW\",\"start_time\":\"10:00\",\"end_time\":\"12:00\"}"; echo
echo "=== 17. BOOKING outside opening hours (should FAIL) ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/bookings/ -d "{\"facility\":1,\"date\":\"$TOMORROW\",\"start_time\":\"23:00\",\"end_time\":\"00:00\"}" | head -c 200; echo
echo "=== 18. PRICE check: book 2 hours at facility 3 (20/hr => 40) ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/bookings/ -d "{\"facility\":3,\"date\":\"$TOMORROW\",\"start_time\":\"14:00\",\"end_time\":\"16:00\"}" | python3 -c "import sys,json;d=json.load(sys.stdin);print('total_price=',d['total_price'],'facility=',d['facility_name'])"
echo "=== 19. CANCEL booking $BOOK_ID ==="
curl -s -H "Authorization: Bearer $CUST_TOK" -X POST $BASE/bookings/$BOOK_ID/cancel/ | python3 -c "import sys,json;print('status:',json.load(sys.stdin)['status'])"
echo "=== 20. SAME slot NOW AVAILABLE after cancel ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/bookings/ -d "{\"facility\":1,\"date\":\"$TOMORROW\",\"start_time\":\"10:00\",\"end_time\":\"11:00\"}" | python3 -c "import sys,json;print('new booking id:',json.load(sys.stdin)['id'])"
echo "=== 21. OWNER stats ==="
curl -s -H "Authorization: Bearer $OWN_TOK" $BASE/bookings/stats/; echo
echo "=== 22. CUSTOMER tries stats (should FAIL 403) ==="
curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $CUST_TOK" $BASE/bookings/stats/; echo
echo "=== 23. REVIEW without completed booking (should FAIL) ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/reviews/ -d '{"facility":2,"rating":5,"comment":"test"}' | head -c 250; echo
echo "=== 24. REVIEW for completed booking (facility 1, past) ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/reviews/ -d '{"facility":1,"rating":5,"comment":"Auto test review - fantastic pitch!"}' | python3 -c "import sys,json;d=json.load(sys.stdin);print('review id:',d['id'],'rating:',d['rating'])"
echo "=== 25. DUPLICATE review same facility (should FAIL) ==="
curl -s -H "Authorization: Bearer $CUST_TOK" $J -X POST $BASE/reviews/ -d '{"facility":1,"rating":3,"comment":"again"}' | head -c 250; echo
echo "=== 26. LIST reviews for facility 1 ==="
curl -s "$BASE/reviews/?facility=1" | python3 -c "import sys,json;d=json.load(sys.stdin);print(len(d),'reviews:',[(r['customer_name'],r['rating']) for r in d])"
echo "=== 27. rating_avg on facility 1 ==="
curl -s $BASE/facilities/1/ | python3 -c "import sys,json;print('rating_avg:',json.load(sys.stdin)['rating_avg'])"
echo "=== 28. Unauthenticated facility create (should FAIL 401) ==="
curl -s -o /dev/null -w "%{http_code}" $J -X POST $BASE/facilities/ -d '{"name":"Anon","sport_type":"other","location":"x","description":"x","price_per_hour":1,"opening_time":"08:00","closing_time":"20:00"}'; echo
echo "=== ALL TESTS DONE ==="