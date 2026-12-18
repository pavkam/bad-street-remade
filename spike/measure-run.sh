cd /Volumes/Entertainment/seatfair-worktrees/bad-street-remade/no-slots-spike
rm -f /private/tmp/claude-502/s/668457341516/scratchpad/measure.log
heavy bash -c '
npm run build > /private/tmp/claude-502/s/668457341516/scratchpad/spike-build.log 2>&1 || { tail -30 /private/tmp/claude-502/s/668457341516/scratchpad/spike-build.log; exit 1; }
CUTS=arrival,zero node tests/replays/spike-measure.mjs /private/tmp/claude-502/s/668457341516/scratchpad/measure-arrival.json || echo "measure arrival failed"
CUTS=shown-all,seenpose-all node tests/replays/spike-measure.mjs /private/tmp/claude-502/s/668457341516/scratchpad/measure-pose-all.json || echo "measure pose-all failed"
CUTS=seen,state,links,zero,speed,fraction,gauge,shown-all,seenpose-all node tests/replays/spike-measure.mjs /private/tmp/claude-502/s/668457341516/scratchpad/measure-final-turn.json || echo "measure final-turn failed"
CUTS=seen,state,links,zero,speed,fraction,gauge,shown-all,seenpose-all,arrival node tests/replays/spike-measure.mjs /private/tmp/claude-502/s/668457341516/scratchpad/measure-final-arrival.json || echo "measure final-arrival failed"
node /private/tmp/claude-502/s/668457341516/scratchpad/compare-measure.mjs arrival pose-all final-turn final-arrival
for name in final-turn fraction pose-all; do
  case $name in final-turn) cuts="seen,state,links,zero,speed,fraction,gauge,shown-all,seenpose-all";; pose-all) cuts="shown-all,seenpose-all";; *) cuts=$name;; esac
  CUTS=$cuts node tools/gates/compare-journeys.mjs /Volumes/Entertainment/seatfair-worktrees/bad-street-remade/no-slots-base . > /private/tmp/claude-502/s/668457341516/scratchpad/journeys-$name.log 2>&1
  echo "journeys $name: $(grep -E "journeys, .* differ" /private/tmp/claude-502/s/668457341516/scratchpad/journeys-$name.log | tail -1), kinds of difference: $(grep -c "first difference" /private/tmp/claude-502/s/668457341516/scratchpad/journeys-$name.log)"
done' > /private/tmp/claude-502/s/668457341516/scratchpad/measure.log 2>&1
echo "MEASURE-EXIT $?" >> /private/tmp/claude-502/s/668457341516/scratchpad/measure.log
