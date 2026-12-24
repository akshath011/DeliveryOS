#!/bin/bash
# DeliveryOS API check for projects, tasks and milestones.
# Usage:  bash scripts/day3-check.sh                         (checks http://localhost:4000)
#         bash scripts/day3-check.sh https://your-api.vercel.app
# Note: it adds one test project, task and milestone, so run "npm run seed" afterwards to reset the demo data.

BASE="${1:-http://localhost:4000}/api"
JSON='Content-Type: application/json'
TMP=$(mktemp -d)
PASS=0
FAIL=0

login() { curl -s -c "$TMP/$1.txt" -o /dev/null -X POST "$BASE/auth/login" -H "$JSON" -d "{\"email\":\"$2\",\"password\":\"Password@123\"}"; }

check() {
  local label="$1" expected="$2"; shift 2
  local got; got=$(curl -s -o "$TMP/out.json" -w "%{http_code}" "$@")
  if [ "$got" = "$expected" ]; then
    PASS=$((PASS+1)); echo "PASS  $label"
  else
    FAIL=$((FAIL+1)); echo "FAIL  $label (expected $expected, got $got) $(head -c 200 "$TMP/out.json")"
  fi
}

field() { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const o=JSON.parse(s);console.log($1)})"; }

login pm priya.sharma@deliveryos.demo
login tm rahul.verma@deliveryos.demo
login tm2 sneha.patil@deliveryos.demo

PROJECT=$(curl -s -b "$TMP/pm.txt" "$BASE/projects" | field "o.projects[0].id")
PROGRAM=$(curl -s -b "$TMP/pm.txt" "$BASE/projects" | field "o.projects[0].programId")
MANAGER=$(curl -s -b "$TMP/pm.txt" "$BASE/projects" | field "o.projects[0].managerId")
TASK=$(curl -s -b "$TMP/tm.txt" "$BASE/projects/$PROJECT/tasks" | field "o.tasks[0].id")
START=$(date +%F); END=$(date -d "+30 days" +%F)
echo "Using project $PROJECT, program $PROGRAM, manager $MANAGER, task $TASK"
echo

check "Not logged in cannot list projects" 401 "$BASE/projects"
check "Wrong password is rejected" 401 -X POST "$BASE/auth/login" -H "$JSON" -d '{"email":"rahul.verma@deliveryos.demo","password":"wrong"}'
check "Team Member can view projects" 200 -b "$TMP/tm.txt" "$BASE/projects"
check "Team Member cannot create a project" 403 -b "$TMP/tm.txt" -X POST "$BASE/projects" -H "$JSON" -d '{}'
check "Project Manager can create a project" 201 -b "$TMP/pm.txt" -X POST "$BASE/projects" -H "$JSON" \
  -d "{\"name\":\"API check project\",\"programId\":$PROGRAM,\"managerId\":$MANAGER,\"startDate\":\"$START\",\"plannedEndDate\":\"$END\",\"plannedBudget\":100000}"
check "End date before start date is rejected" 400 -b "$TMP/pm.txt" -X POST "$BASE/projects" -H "$JSON" \
  -d "{\"name\":\"Bad dates\",\"programId\":$PROGRAM,\"managerId\":$MANAGER,\"startDate\":\"$END\",\"plannedEndDate\":\"$START\",\"plannedBudget\":1}"
check "Unknown program is rejected" 400 -b "$TMP/pm.txt" -X POST "$BASE/projects" -H "$JSON" \
  -d "{\"name\":\"Bad program\",\"programId\":999999,\"managerId\":$MANAGER,\"startDate\":\"$START\",\"plannedEndDate\":\"$END\",\"plannedBudget\":1}"
check "Project Manager can create a task" 201 -b "$TMP/pm.txt" -X POST "$BASE/projects/$PROJECT/tasks" -H "$JSON" \
  -d "{\"title\":\"API check task\",\"dueDate\":\"$END\"}"
check "Percent complete above 100 is rejected" 400 -b "$TMP/pm.txt" -X POST "$BASE/projects/$PROJECT/tasks" -H "$JSON" \
  -d "{\"title\":\"Bad percent\",\"dueDate\":\"$END\",\"percentComplete\":150}"
check "Team Member can update progress on own task" 200 -b "$TMP/tm.txt" -X PATCH "$BASE/tasks/$TASK" -H "$JSON" -d '{"percentComplete":60}'
check "Team Member cannot change a task title" 400 -b "$TMP/tm.txt" -X PATCH "$BASE/tasks/$TASK" -H "$JSON" -d '{"title":"changed"}'
check "Another Team Member cannot update that task" 403 -b "$TMP/tm2.txt" -X PATCH "$BASE/tasks/$TASK" -H "$JSON" -d '{"percentComplete":10}'
check "Project Manager can create a milestone" 201 -b "$TMP/pm.txt" -X POST "$BASE/projects/$PROJECT/milestones" -H "$JSON" \
  -d "{\"name\":\"API check milestone\",\"targetDate\":\"$END\"}"
check "Team Member cannot create a milestone" 403 -b "$TMP/tm.txt" -X POST "$BASE/projects/$PROJECT/milestones" -H "$JSON" \
  -d "{\"name\":\"Nope\",\"targetDate\":\"$END\"}"
check "Invalid project id is rejected" 400 -b "$TMP/pm.txt" "$BASE/projects/abc"
check "Missing project returns 404" 404 -b "$TMP/pm.txt" "$BASE/projects/999999"

echo
echo "Passed: $PASS   Failed: $FAIL"
[ "$FAIL" -eq 0 ] && echo "All checks passed. Now run: npm run seed   (resets the demo data)"
rm -rf "$TMP"
