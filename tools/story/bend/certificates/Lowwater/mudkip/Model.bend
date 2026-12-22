import Base

# Conservative dry-land model: ordinary ground or grass, elevation 3,
# no collision bits, and no NPC initially occupying the cell.
def cell(+x: U32, +y: U32, width: U32, height: U32, +block: U32, +behavior: U32, occupied: Bool) -> Bool:
  Bool.and(U32.is_lt(x, width),
    Bool.and(U32.is_lt(y, height),
      Bool.and(U32.is_zero(U32.and(block, 3072)),
        Bool.and(U32.is_eq(U32.and(block, 61440), 12288),
          Bool.and(Bool.or(U32.is_zero(behavior), Bool.or(U32.is_eq(behavior, 2), U32.is_eq(behavior, 3))), Bool.not(occupied))))))

def adjacent(+x: U32, +y: U32, +a: U32, +b: U32) -> Bool:
  Bool.or(
    Bool.and(U32.is_eq(y, b), Bool.or(U32.is_eq(U32.add(x, 1), a), U32.is_eq(U32.add(a, 1), x))),
    Bool.and(U32.is_eq(x, a), Bool.or(U32.is_eq(U32.add(y, 1), b), U32.is_eq(U32.add(b, 1), y))))
