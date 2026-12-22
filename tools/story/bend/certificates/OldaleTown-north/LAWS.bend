import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(10, 19, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 18, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(10, 19, 10, 18) == True{} : Bool}

law cell_2:
  {Model.cell(10, 17, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 18, 10, 17) == True{} : Bool}

law cell_3:
  {Model.cell(10, 16, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(10, 17, 10, 16) == True{} : Bool}

law cell_4:
  {Model.cell(10, 15, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(10, 16, 10, 15) == True{} : Bool}

law cell_5:
  {Model.cell(10, 14, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(10, 15, 10, 14) == True{} : Bool}

law cell_6:
  {Model.cell(10, 13, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(10, 14, 10, 13) == True{} : Bool}

law cell_7:
  {Model.cell(10, 12, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(10, 13, 10, 12) == True{} : Bool}

law cell_8:
  {Model.cell(10, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(10, 12, 10, 11) == True{} : Bool}

law cell_9:
  {Model.cell(10, 10, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(10, 11, 10, 10) == True{} : Bool}

law cell_10:
  {Model.cell(10, 9, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(10, 10, 10, 9) == True{} : Bool}

law cell_11:
  {Model.cell(10, 8, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(10, 9, 10, 8) == True{} : Bool}

law cell_12:
  {Model.cell(10, 7, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(10, 8, 10, 7) == True{} : Bool}

law cell_13:
  {Model.cell(10, 6, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(10, 7, 10, 6) == True{} : Bool}

law cell_14:
  {Model.cell(10, 5, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(10, 6, 10, 5) == True{} : Bool}

law cell_15:
  {Model.cell(10, 4, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(10, 5, 10, 4) == True{} : Bool}

law cell_16:
  {Model.cell(10, 3, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(10, 4, 10, 3) == True{} : Bool}

law cell_17:
  {Model.cell(10, 2, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(10, 3, 10, 2) == True{} : Bool}

law cell_18:
  {Model.cell(10, 1, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(10, 2, 10, 1) == True{} : Bool}

law cell_19:
  {Model.cell(10, 0, 20, 20, 12754, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(10, 1, 10, 0) == True{} : Bool}
