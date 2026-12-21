import { expect, test } from 'bun:test'
import { routineChoices, routineName } from './routines'

test('movement types read as what the character does', () => {
  const names = Object.fromEntries(
    [
      'FACE_DOWN',
      'FACE_DOWN_AND_LEFT',
      'FACE_DOWN_UP_AND_LEFT',
      'LOOK_AROUND',
      'WANDER_AROUND',
      'WANDER_UP_AND_DOWN',
      'WALK_LEFT_AND_RIGHT',
      'WALK_SEQUENCE_UP_RIGHT_LEFT_DOWN',
      'WALK_SLOWLY_IN_PLACE_UP',
      'JOG_IN_PLACE_LEFT',
      'COPY_PLAYER',
      'COPY_PLAYER_OPPOSITE_IN_GRASS',
      'SWIM_IN_CIRCLES',
    ].map((name) => [name, routineName(`MOVEMENT_TYPE_${name}`)]),
  )
  expect(names).toEqual({
    FACE_DOWN: 'Stands facing down',
    FACE_DOWN_AND_LEFT: 'Looks down and left',
    FACE_DOWN_UP_AND_LEFT: 'Looks down, up and left',
    LOOK_AROUND: 'Looks around',
    WANDER_AROUND: 'Wanders',
    WANDER_UP_AND_DOWN: 'Wanders up and down',
    WALK_LEFT_AND_RIGHT: 'Paces left and right',
    WALK_SEQUENCE_UP_RIGHT_LEFT_DOWN: 'Walks a loop: up, right, left, down',
    WALK_SLOWLY_IN_PLACE_UP: 'Steps slowly in place, facing up',
    JOG_IN_PLACE_LEFT: 'Jogs in place, facing left',
    COPY_PLAYER: 'Copies the player',
    COPY_PLAYER_OPPOSITE_IN_GRASS: 'Copies the player (opposite in grass)',
    SWIM_IN_CIRCLES: 'Swim in circles',
  })
})

test('the common ones lead the list and a value the engine does not list stays selectable', () => {
  const choices = routineChoices(['MOVEMENT_TYPE_BURIED', 'MOVEMENT_TYPE_LOOK_AROUND', 'MOVEMENT_TYPE_FACE_DOWN'], 'MOVEMENT_TYPE_CUSTOM')
  expect(choices.map((choice) => choice.value)).toEqual([
    'MOVEMENT_TYPE_FACE_DOWN',
    'MOVEMENT_TYPE_LOOK_AROUND',
    'MOVEMENT_TYPE_CUSTOM',
    'MOVEMENT_TYPE_BURIED',
  ])
})
