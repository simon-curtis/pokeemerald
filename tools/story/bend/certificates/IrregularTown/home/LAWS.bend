import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 16, 32, 30, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(8, 16, 32, 30, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 16, 8, 16) == True{} : Bool}

law cell_2:
  {Model.cell(7, 16, 32, 30, 12761, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(8, 16, 7, 16) == True{} : Bool}

law cell_3:
  {Model.cell(7, 15, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(7, 16, 7, 15) == True{} : Bool}

law cell_4:
  {Model.cell(6, 15, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(7, 15, 6, 15) == True{} : Bool}

law cell_5:
  {Model.cell(6, 14, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(6, 15, 6, 14) == True{} : Bool}

law cell_6:
  {Model.cell(6, 13, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(6, 14, 6, 13) == True{} : Bool}

law cell_7:
  {Model.cell(6, 12, 32, 30, 12801, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(6, 13, 6, 12) == True{} : Bool}
