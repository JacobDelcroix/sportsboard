# Basketball, football, and volleyball

One editor or viewer element owns one sport. Sport selection belongs to the surrounding application: render a new element when the user changes sport.

## Shared editor tools

Every sport automatically receives the generic `core` tools:

- a transparent colored zone;
- multiline free text;
- a free letter or number marker;
- a hurdle;
- a pole.

These elements use native Konva shapes and do not accept movement attachments. Their stacking order is fixed: colored zones sit directly above the surface, free text sits above colored zones, then movements and regular elements render above both. Players, equipment, and routes therefore retain pointer priority where they overlap, while text can always remain readable over a zone regardless of insertion order. The colored zone is the only resizable built-in element: select it, then drag its edge or corner handles to extend it horizontally and vertically. Select a visible, unobstructed part of a background item to move or edit it. Free text accepts line breaks and up to 500 characters.

Hurdles and poles are inserted into the sport's existing Equipment section instead of creating another toolbox section.

Movements accept an optional label. Run, dribble, and pass can be converted from the Inspector without changing endpoints, element attachments, waypoints, color, or label.

## Basketball

```html
<sports-board-editor sport="basketball" locale="en"></sports-board-editor>
<sports-board-viewer sport="basketball" locale="en"></sports-board-viewer>
```

Available surfaces:

- `basketball.halfcourt`;
- `basketball.fullcourt`.

Both surfaces include 1.25 metres of usable wooden floor around every court boundary. The inset boundary lines make the playing area explicit while leaving enough room for waiting players, coaches, and equipment without overwhelming the diagram.

Available editor elements:

- attackers numbered 1–5;
- defenders numbered 1–5;
- basketball;
- cone;
- agility ladder;
- coach;
- training hoop;
- additional basket.

Available movements:

- run;
- dribble;
- pass;
- shot;
- screen.

The ball can snap to an attacker, defender, or coach and follows that element. Movements can also attach to players or coaches, never to the ball, training hoops, or additional baskets. The two additional pieces of equipment remain freely movable and rotatable.

For faster editing, select an attacker, defender, or coach before clicking the Ball tool. The new ball is immediately attached to that selection. Dragging the Ball tool onto the board still creates a freely positioned ball.

Defenders inserted on the half court start at a 180-degree rotation so the basket is naturally behind them. Full-court defenders keep the neutral orientation because either basket may be defended. This default applies only when inserting an element; rotation remains editable afterward.

Programmatic movement helpers are also exported:

```js
import { Basketball } from '@jacobdelcroix/sportsboard/basketball/viewer';

board.add(Basketball.pass('player-1', 'player-2'));
board.add(Basketball.run('player-2', { x: 0.7, y: 0.25 }));
```

## Football

```html
<sports-board-editor sport="football" locale="en"></sports-board-editor>
<sports-board-viewer sport="football" locale="en"></sports-board-viewer>
```

Available surfaces:

- `football.halfpitch`;
- `football.fullpitch`.

The playable areas use the proportions and main markings of a 105 × 68 metre pitch. The half pitch keeps a 68 × 52.5 metre playing area. Both surfaces add four metres of usable grass outside every touchline and goal line; goals are rendered in this outer area.

Available editor elements:

- players numbered 1–11;
- football.

Available movements:

- run;
- dribble;
- pass;
- shot.

The football can snap to a player and follows that player. It cannot become a movement endpoint.

Selecting a player before clicking the Ball tool attaches the new ball immediately. Dragging the tool onto the pitch remains available for free placement.

Programmatic helpers are exported in the same way:

```js
import { Football } from '@jacobdelcroix/sportsboard/football/viewer';

board.add(Football.run('player-7', { x: 0.18, y: 0.25 }));
board.add(Football.pass('player-9', 'player-10'));
```

## Volleyball

```html
<sports-board-editor sport="volleyball" locale="en"></sports-board-editor>
<sports-board-viewer sport="volleyball" locale="en"></sports-board-viewer>
```

Available surfaces:

- `volleyball.halfcourt`;
- `volleyball.fullcourt`.

The playable areas use the proportions and main markings of an 18 × 9 metre court. The half court keeps one 9 × 9 metre side with the net on its boundary; both surfaces add three metres of usable floor outside every boundary line. The net, its posts, and the antennae are rendered in this outer area so players and routes stay inside the playable surface.

Available editor elements:

- team A players numbered 1–6 (`volleyball.attacker`);
- team B players numbered 1–6 (`volleyball.defender`);
- volleyball;
- coach;
- cone.

Volleyball has no attacking and defending sides, so the palette names the two element types « Team A » and « Team B », and the Sequence panel writes their players A1…A6 and B1…B6.

Available movements, and how each one is played back:

| Movement | Played like | On the court |
| --- | --- | --- |
| run | run | the player moves along the arrow |
| serve | shot | the ball flies from behind the end line |
| pass | pass | reception or dig: the ball goes to a teammate |
| set | pass | the ball goes to the hitter, the setter stays |
| spike | shot | the ball is hit over the net |
| block | screen | the blocker moves along the net |

A tapped tool lands on its own side of the net (team A on the left of the full court and below the net on the half court, team B across it, the coach by the side line) instead of in the centre, which is the net.

The volleyball can snap to an attacker, defender, or coach and follows that element. Movements can also attach to players, coaches, or cones, never to the ball.

Selecting an attacker, defender, or coach before clicking the Ball tool attaches the new ball immediately. Dragging the tool onto the court still creates a freely positioned ball.

Programmatic helpers are exported in the same way:

```js
import { Volleyball } from '@jacobdelcroix/sportsboard/volleyball/viewer';

board.add(Volleyball.serve({ x: .5, y: .95 }, 'player-4'));
board.add(Volleyball.pass('player-4', 'player-1'));
board.add(Volleyball.set('player-1', 'player-2'));
board.add(Volleyball.spike('player-1', { x: .55, y: .12 }));
```

## Localized sport labels

Set `locale="en"` or `locale="fr"` on the custom element. Applications can copy a sport JSON catalog and pass their version through `sportMessages`:

```js
import customBasketball from './locales/basketball.fr.json';

document.querySelector('sports-board-editor').options = {
  sportMessages: customBasketball
};
```

Unspecified keys fall back to the selected built-in language.

The sport factories remain available for thumbnail generation, imperative class usage, and custom integrations.
