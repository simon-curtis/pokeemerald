import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(8, 11, 28, 24, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 11, 8, 11) == True{} : Bool}

law cell_2:
  {Model.cell(8, 10, 28, 24, 12753, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(8, 11, 8, 10) == True{} : Bool}

law cell_3:
  {Model.cell(7, 10, 28, 24, 12753, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(8, 10, 7, 10) == True{} : Bool}

law cell_4:
  {Model.cell(6, 10, 28, 24, 12753, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(7, 10, 6, 10) == True{} : Bool}

law cell_5:
  {Model.cell(5, 10, 28, 24, 12753, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(6, 10, 5, 10) == True{} : Bool}

law cell_6:
  {Model.cell(5, 9, 28, 24, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(5, 10, 5, 9) == True{} : Bool}

law cell_7:
  {Model.cell(5, 8, 28, 24, 12801, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(5, 9, 5, 8) == True{} : Bool}
