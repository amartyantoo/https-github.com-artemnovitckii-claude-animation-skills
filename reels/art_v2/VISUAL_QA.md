# Visual QA

Baseline for all three brands was Actions run 47854647727. The original contact sheets showed Whyomaly's clipped ramp ends and detached labels, a sparsely dressed corridor with a barely visible Clue After Dark figure, and a Perilvote vote card with little visible setting.

| Brand | First V2 preflight finding | Revision |
| --- | --- | --- |
| Whyomaly | At the edges of the swing, the bob and heading overlapped the portrait crop. The scientific arrow had a fixed arrowhead angle. | Backed off and re-aimed the cameras. The revised trajectory and endpoint marks fit in the frame and the arrowhead follows the projected tangent. The payoff freezes at the first return to the start height. |
| Clue After Dark | The establishing angle crowded out the set dressing. The reveal cut off the dummy's head and much of its platform. | Opened up the establishing angle to show the practical, door bays and pipes. Pulled back the reveal to include the dummy from head to base. The shot cuts from the key to the turning drill dummy to resolve the premise. |
| Perilvote | The vote card and faces read clearly, but the officials' hands hovered above the evidence. | Repositioned the table and clipboard so the technician can slide the order within the original arm rig's reach. Preserved equal option widths, typography and color on the seven-second hold. |

## Dynamic Perilvote arm inversion

The reported baseline was commit `df42066cd7b1c2e5039433f622c5b817c0212a0f`, Actions run `47864579415`. In the medium flood-control shot, the glasses technician looked screen left, but the actor kept the default unmirrored root. The shot authored one target in normalized screen axes and passed it as a canonical rig offset, with no inverse root transform for lean or facing. Its two hard-coded elbow branch signs went into an IK helper whose lateral terms already depended on the socket side. The wrist could hit the jaw or appear behind the head after clamping an unreachable target. The intent was further obscured by painting both sleeves in front of the jacket and anchoring inserts to separately drafted hands and paper positions.

The canonical L/R sockets remain at x = −0.10 and +0.10 with y = −0.535. The corrected rig transforms each world target into that socket's coordinate system, solves fixed segment lengths with a consistent bend branch, and transforms the result back through the same root. Drawing uses the resulting wrist and joint chain. The far sleeve is drawn before the jacket, then the near sleeve, with the gripping fingers redrawn over the attached object when the shot requires it. This also covers left-facing and right-facing shots without swapping call-site arm labels.

The first revised rig preflight showed a carry turn flattening the face and an unclear button press. The next pass preserved face width through the profile, placed the button against the solved fingertip, and matched planted shoes to the contact shadow. These findings came from captured frames. The numerical suite checks mirrored coordinates, ranges, limb lengths, reachable targets, planted feet, attachments and per-frame continuity. It supplements frame and video review.

## Production close-up and forward grips — 2026-12-08

The Ward Video insert in *The Second Sunrise* exposed a separate anatomy defect in production run [47926427047](https://github.com/cozmin47-cloud/claude-animation-skills/actions/runs/47926427047). The insert replaced the solved shoulder with a screen-edge point and translated the elbow to meet the phone. This produced a reversed silhouette and broke the relationship between the sleeve segments. The full-body forward grip also needed an explicit elbow bend for this pose.

Evidence inserts now solve from the off-screen shoulder set by the shot framing. They use stable upper-arm and forearm lengths and mirror the bend with the camera entry side. Props and the handclasp share the resulting wrist contacts. Wider shots select the forward bend in canonical rig coordinates before mirroring. The original run is retained as a historical comparison. The replacement review renders remain unapproved.

Native frame comparisons cover the phone at 24.60 and 25.63 seconds, the opening photograph, wider forward holds, and both sides of the handclasp. Regression tests cover elbow direction, sleeve lengths, wrist attachment, a turning coin, and mirrored reach geometry.
