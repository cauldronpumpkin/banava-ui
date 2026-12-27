# ui-gauge
One value on a half dial, when it matters whether it is good or bad.

```html
<ui-gauge id="noise" label="Noise in the room" value="54" min="20" max="110" unit="dB" zones="50 good Quiet, 80 warn Busy, 110 bad Harmful"></ui-gauge>
```
- `value`, `min`, `max`: also properties; a new value turns the needle
- `zones`: with commas, each "up to this number, tone, name". Tones: `good`, `warn`, `bad`, or none. The name of the zone stands under the figure, so colour is never the only sign.
- `unit`, `label`

For progress towards a goal use `ui-ring`, for a figure and its change `ui-stat`, over time `ui-chart`. Set the value a few times a second at most.
