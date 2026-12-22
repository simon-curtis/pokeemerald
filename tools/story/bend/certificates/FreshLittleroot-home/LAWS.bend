import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(8, 11, 20, 20, 12760, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 11, 8, 11) == True{} : Bool}

law cell_2:
  {Model.cell(8, 10, 20, 20, 12760, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(8, 11, 8, 10) == True{} : Bool}

law cell_3:
  {Model.cell(7, 10, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(8, 10, 7, 10) == True{} : Bool}

law cell_4:
  {Model.cell(6, 10, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(7, 10, 6, 10) == True{} : Bool}

law cell_5:
  {Model.cell(5, 10, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(6, 10, 5, 10) == True{} : Bool}

law cell_6:
  {Model.cell(4, 10, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(5, 10, 4, 10) == True{} : Bool}

law cell_7:
  {Model.cell(3, 10, 20, 20, 12760, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(4, 10, 3, 10) == True{} : Bool}

law cell_8:
  {Model.cell(3, 9, 20, 20, 12760, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(3, 10, 3, 9) == True{} : Bool}

law cell_9:
  {Model.cell(3, 8, 20, 20, 12760, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(3, 9, 3, 8) == True{} : Bool}

law cell_10:
  {Model.cell(3, 7, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(3, 8, 3, 7) == True{} : Bool}
