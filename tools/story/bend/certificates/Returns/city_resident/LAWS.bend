import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 20, 10, 20) == True{} : Bool}

law cell_2:
  {Model.cell(10, 19, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 20, 10, 19) == True{} : Bool}

law cell_3:
  {Model.cell(10, 18, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(10, 19, 10, 18) == True{} : Bool}

law cell_4:
  {Model.cell(10, 17, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(10, 18, 10, 17) == True{} : Bool}

law cell_5:
  {Model.cell(10, 16, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(10, 17, 10, 16) == True{} : Bool}

law cell_6:
  {Model.cell(10, 15, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(10, 16, 10, 15) == True{} : Bool}

law cell_7:
  {Model.cell(10, 14, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(10, 15, 10, 14) == True{} : Bool}

law cell_8:
  {Model.cell(10, 13, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(10, 14, 10, 13) == True{} : Bool}

law cell_9:
  {Model.cell(10, 12, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(10, 13, 10, 12) == True{} : Bool}

law cell_10:
  {Model.cell(10, 11, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(10, 12, 10, 11) == True{} : Bool}

law cell_11:
  {Model.cell(10, 10, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(10, 11, 10, 10) == True{} : Bool}

law cell_12:
  {Model.cell(10, 9, 32, 26, 12753, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(10, 10, 10, 9) == True{} : Bool}

law cell_13:
  {Model.cell(10, 8, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(10, 9, 10, 8) == True{} : Bool}
