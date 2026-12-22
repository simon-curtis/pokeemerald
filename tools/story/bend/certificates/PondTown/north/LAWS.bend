import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 16, 32, 30, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 16, 32, 30, 12762, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 16, 10, 16) == True{} : Bool}

law cell_2:
  {Model.cell(10, 15, 32, 30, 12762, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 16, 10, 15) == True{} : Bool}

law cell_3:
  {Model.cell(10, 14, 32, 30, 12754, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(10, 15, 10, 14) == True{} : Bool}

law cell_4:
  {Model.cell(10, 13, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(10, 14, 10, 13) == True{} : Bool}

law cell_5:
  {Model.cell(10, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(10, 13, 10, 12) == True{} : Bool}

law cell_6:
  {Model.cell(10, 11, 32, 30, 12768, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(10, 12, 10, 11) == True{} : Bool}

law cell_7:
  {Model.cell(10, 10, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(10, 11, 10, 10) == True{} : Bool}

law cell_8:
  {Model.cell(10, 9, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(10, 10, 10, 9) == True{} : Bool}

law cell_9:
  {Model.cell(10, 8, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(10, 9, 10, 8) == True{} : Bool}

law cell_10:
  {Model.cell(10, 7, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(10, 8, 10, 7) == True{} : Bool}

law cell_11:
  {Model.cell(10, 6, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(10, 7, 10, 6) == True{} : Bool}

law cell_12:
  {Model.cell(10, 5, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(10, 6, 10, 5) == True{} : Bool}

law cell_13:
  {Model.cell(10, 4, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(10, 5, 10, 4) == True{} : Bool}

law cell_14:
  {Model.cell(10, 3, 32, 30, 12752, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(10, 4, 10, 3) == True{} : Bool}

law cell_15:
  {Model.cell(10, 2, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(10, 3, 10, 2) == True{} : Bool}

law cell_16:
  {Model.cell(10, 1, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(10, 2, 10, 1) == True{} : Bool}

law cell_17:
  {Model.cell(10, 0, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(10, 1, 10, 0) == True{} : Bool}
