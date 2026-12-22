import Base
import ./Model.bend as Model

law entry:
  {Model.member(8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_0:
  {Model.local_edge(8962, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_1:
  {Model.local_edge(8962, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_2:
  {Model.local_edge(8960, 8961, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_3:
  {Model.local_edge(8960, 8962, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_4:
  {Model.local_edge(8960, 8963, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_5:
  {Model.local_edge(8960, 8965, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_6:
  {Model.local_edge(8960, 8966, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_7:
  {Model.local_edge(8966, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_8:
  {Model.local_edge(8966, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_9:
  {Model.local_edge(8963, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_10:
  {Model.local_edge(8963, 8964, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_11:
  {Model.local_edge(8964, 8963, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_12:
  {Model.local_edge(8964, 8963, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_13:
  {Model.local_edge(8961, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_14:
  {Model.local_edge(8961, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_15:
  {Model.local_edge(8965, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law edge_16:
  {Model.local_edge(8965, 8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law script_destination_0:
  {Model.member(8960, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}

law script_destination_1:
  {Model.member(8963, [8962, 8960, 8966, 8963, 8964, 8961, 8965]) == True{} : Bool}
