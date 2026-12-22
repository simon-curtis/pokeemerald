import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 16, 32, 30, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(9, 17, 32, 30, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 16, 9, 17) == True{} : Bool}

law cell_2:
  {Model.cell(9, 18, 32, 30, 12769, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(9, 17, 9, 18) == True{} : Bool}

law cell_3:
  {Model.cell(9, 19, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(9, 18, 9, 19) == True{} : Bool}

law cell_4:
  {Model.cell(9, 20, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(9, 19, 9, 20) == True{} : Bool}

law cell_5:
  {Model.cell(9, 21, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(9, 20, 9, 21) == True{} : Bool}

law cell_6:
  {Model.cell(9, 22, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(9, 21, 9, 22) == True{} : Bool}

law cell_7:
  {Model.cell(9, 23, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(9, 22, 9, 23) == True{} : Bool}

law cell_8:
  {Model.cell(9, 24, 32, 30, 12292, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(9, 23, 9, 24) == True{} : Bool}

law cell_9:
  {Model.cell(9, 25, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(9, 24, 9, 25) == True{} : Bool}

law cell_10:
  {Model.cell(8, 25, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(9, 25, 8, 25) == True{} : Bool}

law cell_11:
  {Model.cell(7, 25, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(8, 25, 7, 25) == True{} : Bool}

law cell_12:
  {Model.cell(6, 25, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(7, 25, 6, 25) == True{} : Bool}

law cell_13:
  {Model.cell(5, 25, 32, 30, 12801, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(6, 25, 5, 25) == True{} : Bool}
