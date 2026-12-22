import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(9, 19, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 20, 9, 19) == True{} : Bool}

law cell_2:
  {Model.cell(9, 18, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(9, 19, 9, 18) == True{} : Bool}

law cell_3:
  {Model.cell(9, 17, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(9, 18, 9, 17) == True{} : Bool}

law cell_4:
  {Model.cell(9, 16, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(9, 17, 9, 16) == True{} : Bool}

law cell_5:
  {Model.cell(9, 15, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(9, 16, 9, 15) == True{} : Bool}

law cell_6:
  {Model.cell(9, 14, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(9, 15, 9, 14) == True{} : Bool}

law cell_7:
  {Model.cell(9, 13, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(9, 14, 9, 13) == True{} : Bool}

law cell_8:
  {Model.cell(9, 12, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(9, 13, 9, 12) == True{} : Bool}

law cell_9:
  {Model.cell(9, 11, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(9, 12, 9, 11) == True{} : Bool}

law cell_10:
  {Model.cell(9, 10, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(9, 11, 9, 10) == True{} : Bool}

law cell_11:
  {Model.cell(9, 9, 32, 26, 12753, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(9, 10, 9, 9) == True{} : Bool}

law cell_12:
  {Model.cell(9, 8, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(9, 9, 9, 8) == True{} : Bool}
