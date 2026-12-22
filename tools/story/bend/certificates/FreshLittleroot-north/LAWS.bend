import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 11, 10, 11) == True{} : Bool}

law cell_2:
  {Model.cell(10, 10, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 11, 10, 10) == True{} : Bool}

law cell_3:
  {Model.cell(10, 9, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(10, 10, 10, 9) == True{} : Bool}

law cell_4:
  {Model.cell(10, 8, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(10, 9, 10, 8) == True{} : Bool}

law cell_5:
  {Model.cell(10, 7, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(10, 8, 10, 7) == True{} : Bool}

law cell_6:
  {Model.cell(10, 6, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(10, 7, 10, 6) == True{} : Bool}

law cell_7:
  {Model.cell(10, 5, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(10, 6, 10, 5) == True{} : Bool}

law cell_8:
  {Model.cell(10, 4, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(10, 5, 10, 4) == True{} : Bool}

law cell_9:
  {Model.cell(10, 3, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(10, 4, 10, 3) == True{} : Bool}

law cell_10:
  {Model.cell(10, 2, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(10, 3, 10, 2) == True{} : Bool}

law cell_11:
  {Model.cell(10, 1, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(10, 2, 10, 1) == True{} : Bool}

law cell_12:
  {Model.cell(10, 0, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(10, 1, 10, 0) == True{} : Bool}
