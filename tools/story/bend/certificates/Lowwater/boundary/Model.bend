import Base

# The exported map set is the active campaign. Each concrete edge must have
# both endpoints in that set. Scripted warps are checked by the same predicate.
def member(+map: U32, maps: List<&2, U32>) -> Bool:
  match maps:
    case Nil{}:
      False{}
    case Con{head, tail}:
      Bool.or(U32.is_eq(map, head), member(map, tail))

def local_edge(source: U32, destination: U32, +maps: List<&2, U32>) -> Bool:
  Bool.and(member(source, maps), member(destination, maps))
