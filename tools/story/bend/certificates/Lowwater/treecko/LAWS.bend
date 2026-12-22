import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(3, 7, 10, 9, 12835, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(4, 7, 10, 9, 12835, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(3, 7, 4, 7) == True{} : Bool}

law cell_2:
  {Model.cell(4, 6, 10, 9, 12870, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(4, 7, 4, 6) == True{} : Bool}

law cell_3:
  {Model.cell(4, 5, 10, 9, 13026, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(4, 6, 4, 5) == True{} : Bool}

law cell_4:
  {Model.cell(4, 4, 10, 9, 13026, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(4, 5, 4, 4) == True{} : Bool}

law cell_5:
  {Model.cell(4, 3, 10, 9, 12854, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(4, 4, 4, 3) == True{} : Bool}

law cell_6:
  {Model.cell(3, 3, 10, 9, 12854, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(4, 3, 3, 3) == True{} : Bool}

law cell_7:
  {Model.cell(2, 3, 10, 9, 12854, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(3, 3, 2, 3) == True{} : Bool}

law cell_8:
  {Model.cell(1, 3, 10, 9, 12853, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(2, 3, 1, 3) == True{} : Bool}
