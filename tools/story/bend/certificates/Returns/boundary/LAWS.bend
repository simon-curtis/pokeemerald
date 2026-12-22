import Base
import ./Model.bend as Model

law entry:
  {Model.member(8706, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_0:
  {Model.local_edge(8709, 8705, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_1:
  {Model.local_edge(8704, 8706, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_2:
  {Model.local_edge(8704, 8706, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_3:
  {Model.local_edge(8705, 8706, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_4:
  {Model.local_edge(8705, 8708, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_5:
  {Model.local_edge(8706, 8704, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_6:
  {Model.local_edge(8706, 8707, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_7:
  {Model.local_edge(8706, 8705, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_8:
  {Model.local_edge(8708, 8705, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_9:
  {Model.local_edge(8708, 8705, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_10:
  {Model.local_edge(8707, 8706, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law edge_11:
  {Model.local_edge(8707, 8706, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law script_destination_0:
  {Model.member(8709, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law script_destination_1:
  {Model.member(8705, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}

law script_destination_2:
  {Model.member(8706, [8709, 8704, 8705, 8706, 8708, 8707]) == True{} : Bool}
